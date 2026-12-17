import * as migration_20261027_154718_initial from './20261027_154718_initial'

import * as migration_20261216_193700_team_members from './20261216_193700_team_members'

export const migrations = [
  {
    up: migration_20261027_154718_initial.up,
    down: migration_20261027_154718_initial.down,
    name: '20261027_154718_initial',
  },
  {
    up: migration_20261216_193700_team_members.up,
    down: migration_20261216_193700_team_members.down,
    name: '20261216_193700_team_members',
  },
]
