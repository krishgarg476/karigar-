# Run the release locally and prepare staging

```powershell
npm.cmd ci
npm.cmd run db:setup
npm.cmd run dev
```

Use [the local storefront](http://127.0.0.1:3000). For production-mode loopback verification stop the dev server and run `npm.cmd run build` then `npm.cmd start`. Check `/api/health` for a `200` and `{"status":"ready"}`. [Environment variables](ENVIRONMENT_VARIABLES.md)

Run `npm.cmd run demo:showcase` for a separate populated installation. Run `npm.cmd run demo:reset-passwords` only while the intended local database is stopped. [Access and walkthrough](DEMO_ACCESS_GUIDE.md)

## Local model and indexing

Python needs trusted installations of PyTorch, Transformers and `huggingface_hub`. The pinned E5 snapshot used in verification contains a 470.6 MB weights file plus tokenizer assets. Check CPU, RAM and free disk before downloading. The runtime uses only files supplied in the local model directory.

```powershell
python -c "from huggingface_hub import snapshot_download; snapshot_download('intfloat/multilingual-e5-small', revision='4a4cddf9cf6d77a61cc1c73f824ec2127773db85', local_dir='.karigar-local/models/multilingual-e5-small', allow_patterns=['model.safetensors','config.json','tokenizer*','sentencepiece*','special_tokens_map.json','README.md'])"
python scripts/local-embeddings.py .karigar-local/models/multilingual-e5-small
```

In a second terminal set `$env:KARIGAR_SEMANTIC_MODE = 'local'` and `KARIGAR_DB_DIR` if using a separate fixture. Stop the web server while running `npm.cmd run search:index` for the same database, then restart it. The command recomputes added or edited public records, removes withdrawn records for the active model and accepts `-- --rebuild`. The live route uses only current public records whose fingerprints match the index. `node scripts/evaluate-semantic-discovery.ts` runs the nine-query relevance probe while embeddings are available and the web app is stopped for that cluster. [Model card](https://huggingface.co/intfloat/multilingual-e5-small)

## Hosted staging gate

Use a clean staging PostgreSQL database and synthetic accounts. Keep local PGlite records and backups on the local machine. Port and rehearse migrations under separately scoped provisioner and runtime roles. Verify catalogue projections and RLS using both anonymous and scoped roles, then test concurrency, HTTPS recovery, private media, callbacks, backup and restore. Deploying the current demo bundle to an HTTPS preview does not provide a hosted database, live financial operations, approved recording or public-launch readiness. [Security report](PRODUCTION_SECURITY_REPORT.md) · [Backup and recovery](BACKUP_AND_RECOVERY.md)
