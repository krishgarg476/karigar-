# Local backup and recovery

Back up an existing PGlite cluster using the same pinned Node and PGlite versions. Stop the app and every other process using that directory before backup, restore or migration. Archive files contain accounts, private recordings and recovery data. Keep archives inside access-controlled storage and outside Git. On Windows set access using the storage folder’s ACL. Transport and encryption follow the owner’s approved policy.

```powershell
$env:KARIGAR_DB_DIR = '.karigar-db'
npm.cmd run db:backup -- .karigar-local/backup-20261207.tar.gz
npm.cmd run db:restore -- .karigar-local/backup-20261207.tar.gz .karigar-local/restore-20261207
$env:KARIGAR_DB_DIR = '.karigar-local/restore-20261207'
npm.cmd run db:migrate
npm.cmd run dev
```

An archive cannot overwrite an existing archive. Restore requires a new directory. Check the expected migration list, accounts, orders, snapshots and message counts before using a restored directory. Validate role sign-in, private attachment access and an existing order after app startup. The isolated backup and restore drill reopened with all 13 migration records. The developer database and operational showcase remain separate.

For a failed deployment use the forward corrective migration or restore a version-matched backup to a new directory and repoint the app after verification. Retain the failed run for diagnosis. No automatic down migration, destructive rollback or hosted backup has been exercised.
