import * as migration_20261219_103202_initial_vault from './20261219_103202_initial_vault';

export const migrations = [
  {
    up: migration_20261219_103202_initial_vault.up,
    down: migration_20261219_103202_initial_vault.down,
    name: '20261219_103202_initial_vault'
  },
];
