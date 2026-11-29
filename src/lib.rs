use anchor_lang::prelude::*;
use anchor_spl::associated_token::AssociatedToken;
use anchor_spl::token_interface::{
    transfer_checked, Mint, TokenAccount, TokenInterface, TransferChecked,
};

declare_id!("Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS");

/// Base SPL mint account size. Token-2022 mints that carry any extension
/// (transfer fee, permanent delegate, transfer hook, ...) are larger than this,
/// so requiring exactly 82 bytes rejects every extension in one check.
const BASE_MINT_LEN: usize = 82;

#[program]
pub mod drip_vault {
    use super::*;

    /// Deposit tokens and lock an immutable release schedule.
    /// Deposit == amount_per_period * num_periods, exactly.
    pub fn create_vault(
        ctx: Context<CreateVault>,
        vault_id: u64,
        recipient: Pubkey,
        amount_per_period: u64,
        period_seconds: i64,
        num_periods: u64,
        start_time: i64,
    ) -> Result<()> {
        require!(amount_per_period > 0, VaultError::InvalidParams);
        require!(num_periods > 0, VaultError::InvalidParams);
        require!(period_seconds > 0, VaultError::InvalidParams);
        require!(
            ctx.accounts.mint.to_account_info().data_len() == BASE_MINT_LEN,
            VaultError::UnsupportedMint
        );

        let now = Clock::get()?.unix_timestamp;
        require!(start_time >= now, VaultError::StartInPast);

        let total = amount_per_period
            .checked_mul(num_periods)
            .ok_or(VaultError::MathOverflow)?;
        // Make sure end-of-schedule math can never overflow later.
        (period_seconds as u64)
            .checked_mul(num_periods)
            .ok_or(VaultError::MathOverflow)?;
        start_time
            .checked_add(period_seconds.checked_mul(num_periods as i64).ok_or(VaultError::MathOverflow)?)
            .ok_or(VaultError::MathOverflow)?;

        let vault = &mut ctx.accounts.vault;
        vault.owner = ctx.accounts.owner.key();
        vault.recipient = recipient;
        vault.mint = ctx.accounts.mint.key();
        vault.vault_id = vault_id;
        vault.amount_per_period = amount_per_period;
        vault.period_seconds = period_seconds;
        vault.num_periods = num_periods;
        vault.start_time = start_time;
        vault.total_deposited = total;
        vault.total_withdrawn = 0;
        vault.bump = ctx.bumps.vault;

        transfer_checked(
            CpiContext::new(
                ctx.accounts.token_program.to_account_info(),
                TransferChecked {
                    from: ctx.accounts.owner_token_account.to_account_info(),
                    mint: ctx.accounts.mint.to_account_info(),
                    to: ctx.accounts.vault_token_account.to_account_info(),
                    authority: ctx.accounts.owner.to_account_info(),
                },
            ),
            total,
            ctx.accounts.mint.decimals,
        )?;

        // Belt and braces: the vault must hold exactly what the schedule promises.
        ctx.accounts.vault_token_account.reload()?;
        require!(
            ctx.accounts.vault_token_account.amount == total,
            VaultError::UnsupportedMint
        );

        emit!(VaultCreated {
            vault: vault.key(),
            owner: vault.owner,
            recipient,
            mint: vault.mint,
            total,
            amount_per_period,
            period_seconds,
            num_periods,
            start_time,
        });
        Ok(())
    }

    /// Permissionless crank. Anyone may call; funds only ever reach `vault.recipient`.
    pub fn withdraw(ctx: Context<Withdraw>) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let vault = &mut ctx.accounts.vault;

        let amount = vault.withdrawable(now)?;
        require!(amount > 0, VaultError::NothingToWithdraw);

        vault.total_withdrawn = vault
            .total_withdrawn
            .checked_add(amount)
            .ok_or(VaultError::MathOverflow)?;
        require!(
            vault.total_withdrawn <= vault.total_deposited,
            VaultError::MathOverflow
        );

        let owner_key = vault.owner;
        let id_bytes = vault.vault_id.to_le_bytes();
        let bump = [vault.bump];
        let seeds: &[&[u8]] = &[b"vault", owner_key.as_ref(), id_bytes.as_ref(), &bump];
        let vault_key = vault.key();

        transfer_checked(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                TransferChecked {
                    from: ctx.accounts.vault_token_account.to_account_info(),
                    mint: ctx.accounts.mint.to_account_info(),
                    to: ctx.accounts.recipient_token_account.to_account_info(),
                    authority: ctx.accounts.vault.to_account_info(),
                },
                &[seeds],
            ),
            amount,
            ctx.accounts.mint.decimals,
        )?;

        emit!(Withdrawn {
            vault: vault_key,
            recipient: ctx.accounts.recipient.key(),
            amount,
            timestamp: now,
        });
        Ok(())
    }
}

#[account]
#[derive(InitSpace)]
pub struct Vault {
    pub owner: Pubkey,
    pub recipient: Pubkey,
    pub mint: Pubkey,
    pub vault_id: u64,
    pub amount_per_period: u64,
    pub period_seconds: i64,
    pub num_periods: u64,
    pub start_time: i64,
    pub total_deposited: u64,
    pub total_withdrawn: u64,
    pub bump: u8,
}

impl Vault {
    /// Amount currently claimable at unix time `now`.
    pub fn withdrawable(&self, now: i64) -> Result<u64> {
        if now < self.start_time {
            return Ok(0);
        }
        let elapsed = (now - self.start_time) as u64;
        let periods = (elapsed / self.period_seconds as u64).min(self.num_periods);
        let unlocked = periods
            .checked_mul(self.amount_per_period)
            .ok_or(VaultError::MathOverflow)?
            .min(self.total_deposited);
        Ok(unlocked.saturating_sub(self.total_withdrawn))
    }
}

#[derive(Accounts)]
#[instruction(vault_id: u64)]
pub struct CreateVault<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,

    pub mint: InterfaceAccount<'info, Mint>,

    #[account(
        mut,
        associated_token::mint = mint,
        associated_token::authority = owner,
        associated_token::token_program = token_program,
    )]
    pub owner_token_account: InterfaceAccount<'info, TokenAccount>,

    #[account(
        init,
        payer = owner,
        space = 8 + Vault::INIT_SPACE,
        seeds = [b"vault", owner.key().as_ref(), vault_id.to_le_bytes().as_ref()],
        bump
    )]
    pub vault: Account<'info, Vault>,

    #[account(
        init,
        payer = owner,
        associated_token::mint = mint,
        associated_token::authority = vault,
        associated_token::token_program = token_program,
    )]
    pub vault_token_account: InterfaceAccount<'info, TokenAccount>,

    pub token_program: Interface<'info, TokenInterface>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Withdraw<'info> {
    /// Anyone. Pays the tx fee and, if needed, the recipient ATA rent.
    #[account(mut)]
    pub caller: Signer<'info>,

    #[account(
        mut,
        seeds = [b"vault", vault.owner.as_ref(), vault.vault_id.to_le_bytes().as_ref()],
        bump = vault.bump,
        has_one = mint,
        has_one = recipient,
    )]
    pub vault: Account<'info, Vault>,

    /// CHECK: only used as the ATA authority; pinned to `vault.recipient` by `has_one`.
    pub recipient: UncheckedAccount<'info>,

    pub mint: InterfaceAccount<'info, Mint>,

    #[account(
        mut,
        associated_token::mint = mint,
        associated_token::authority = vault,
        associated_token::token_program = token_program,
    )]
    pub vault_token_account: InterfaceAccount<'info, TokenAccount>,

    /// Always the recipient's ATA for this mint; created on first withdraw if missing.
    #[account(
        init_if_needed,
        payer = caller,
        associated_token::mint = mint,
        associated_token::authority = recipient,
        associated_token::token_program = token_program,
    )]
    pub recipient_token_account: InterfaceAccount<'info, TokenAccount>,

    pub token_program: Interface<'info, TokenInterface>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

#[event]
pub struct VaultCreated {
    pub vault: Pubkey,
    pub owner: Pubkey,
    pub recipient: Pubkey,
    pub mint: Pubkey,
    pub total: u64,
    pub amount_per_period: u64,
    pub period_seconds: i64,
    pub num_periods: u64,
    pub start_time: i64,
}

#[event]
pub struct Withdrawn {
    pub vault: Pubkey,
    pub recipient: Pubkey,
    pub amount: u64,
    pub timestamp: i64,
}

#[error_code]
pub enum VaultError {
    #[msg("Invalid schedule parameters")]
    InvalidParams,
    #[msg("Start time is in the past")]
    StartInPast,
    #[msg("Math overflow")]
    MathOverflow,
    #[msg("Nothing available to withdraw yet")]
    NothingToWithdraw,
    #[msg("Mint not supported (extensions or transfer fees detected)")]
    UnsupportedMint,
}
