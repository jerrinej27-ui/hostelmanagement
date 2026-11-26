import { storage, DatabaseSchema } from './storage.ts';

export interface Migration {
  version: number;
  name: string;
  up: (data: DatabaseSchema) => void;
  down: (data: DatabaseSchema) => void;
}

const MIGRATIONS: Migration[] = [
  {
    version: 2,
    name: '002_add_restroom_and_ac_ratios',
    up: (data: DatabaseSchema) => {
      // Ensure all blocks have restroomsPerFloor and acPercentage fields
      for (const block of data.campus.blocks) {
        if (typeof block.restroomsPerFloor !== 'number') {
          block.restroomsPerFloor = 2;
        }
        if (typeof block.acPercentage !== 'number') {
          block.acPercentage = 50;
        }
      }
    },
    down: (data: DatabaseSchema) => {
      // Revert if needed
      for (const block of data.campus.blocks) {
        delete (block as any).restroomsPerFloor;
        delete (block as any).acPercentage;
      }
    },
  },
  {
    version: 3,
    name: '003_add_gamification_and_provenance_tags',
    up: (data: DatabaseSchema) => {
      // Ensure all students have gamificationPoints and badges array
      for (const student of data.students) {
        if (typeof student.gamificationPoints !== 'number') {
          student.gamificationPoints = 100;
        }
        if (!Array.isArray(student.badges)) {
          student.badges = ['Resident'];
        }
      }
    },
    down: (data: DatabaseSchema) => {
      for (const student of data.students) {
        delete (student as any).gamificationPoints;
        delete (student as any).badges;
      }
    },
  },
];

export class MigrationEngine {
  public static executePendingMigrations(): { appliedCount: number; currentVersion: number; backupTaken: string } {
    const data = storage.getData();
    const appliedVersions = new Set(data.migrations.map(m => m.version));
    const pending = MIGRATIONS.filter(m => !appliedVersions.has(m.version)).sort((a, b) => a.version - b.version);

    if (pending.length === 0) {
      return {
        appliedCount: 0,
        currentVersion: data.version,
        backupTaken: 'none_required',
      };
    }

    // MANDATORY: Take pre-migration verified backup with SHA-256 before modifying
    const backupResult = storage.createBackup(`pre_migration_v${data.version}`);

    let count = 0;
    for (const m of pending) {
      try {
        console.log(`Applying migration ${m.version}: ${m.name}`);
        m.up(data);
        data.version = m.version;
        data.migrations.push({
          version: m.version,
          name: m.name,
          appliedAt: new Date().toISOString(),
        });
        count++;
      } catch (err) {
        console.error(`Migration ${m.version} failed:`, err);
        // Rollback using backup
        storage.restoreBackup(backupResult.backupFile);
        throw new Error(`Migration ${m.version} failed, rolled back to pre-migration snapshot: ${backupResult.backupFile}`);
      }
    }

    storage.addAuditLog({
      actorId: 'system',
      actorName: 'Migration Runner',
      actorRole: 'admin',
      action: 'MIGRATIONS_APPLIED',
      targetEntity: 'DatabaseSchema',
      targetId: `v${data.version}`,
      details: `Successfully applied ${count} migrations up to version ${data.version}`,
      status: 'success',
    });

    return {
      appliedCount: count,
      currentVersion: data.version,
      backupTaken: backupResult.backupFile,
    };
  }

  public static rollbackLatest(): { success: boolean; rolledBackVersion: number; message: string } {
    const data = storage.getData();
    if (data.migrations.length <= 1) {
      return { success: false, rolledBackVersion: data.version, message: 'Cannot rollback initial baseline migration (v1)' };
    }

    const latest = data.migrations[data.migrations.length - 1];
    const migrationDef = MIGRATIONS.find(m => m.version === latest.version);

    if (!migrationDef) {
      return { success: false, rolledBackVersion: data.version, message: `No rollback definition found for version ${latest.version}` };
    }

    // Take backup before rollback
    storage.createBackup(`pre_rollback_v${latest.version}`);

    try {
      migrationDef.down(data);
      data.migrations.pop();
      const prevVersion = data.migrations[data.migrations.length - 1]?.version || 1;
      data.version = prevVersion;

      storage.addAuditLog({
        actorId: 'system',
        actorName: 'Migration Runner',
        actorRole: 'admin',
        action: 'MIGRATION_ROLLED_BACK',
        targetEntity: 'DatabaseSchema',
        targetId: `v${latest.version}`,
        details: `Rolled back migration ${latest.version} (${latest.name}) to version ${prevVersion}`,
        status: 'success',
      });

      return { success: true, rolledBackVersion: latest.version, message: `Successfully rolled back to v${prevVersion}` };
    } catch (err: any) {
      return { success: false, rolledBackVersion: latest.version, message: `Rollback failed: ${err.message}` };
    }
  }
}
