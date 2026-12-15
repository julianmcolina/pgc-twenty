# PGC parallel Twenty trial

Pinned application: upstream `twenty/v2.70.0`, commit `b2276f12b68a44cb4a2d326549bc32cd0988bc36`.
The app currently uses the unmodified official release image by digest; this fork adds reproducible deployment configuration, not a rebuilt or modified application binary. `main` follows the upstream fork; `pgc/trial-v2.70.0` pins the reviewed trial.

The trial is independent of PGC production. Its database and Redis are private Docker volumes; only the app binds to localhost. Gmail, Microsoft, billing and telemetry are disabled. There are no production credentials. Logger email mode has no external delivery transport. Do not connect production senders or import business data as part of bootstrap.

From this directory, generate `.env` once:

```sh
python3 setup.py --server-url https://YOUR-TAILNET-HOST:43194
docker compose config --quiet
docker compose up -d --wait db redis
```

Initialize a new database sequentially without running the full web server during migration:

```sh
docker compose run --rm --no-deps --entrypoint node server dist/database/scripts/setup-db.js
docker compose run --rm --no-deps --entrypoint node server -e 'const {connectionSource}=require("./dist/database/typeorm/core/core.datasource"); connectionSource.initialize().then(()=>connectionSource.runMigrations({transaction:"all"})).then(r=>console.log("Legacy migrations applied:",r.length)).finally(()=>connectionSource.destroy()).catch(e=>{console.error(e);process.exitCode=1;});'
docker compose run --rm --no-deps --entrypoint node server dist/command/command run-instance-commands --force --include-slow
docker compose run --rm --no-deps --entrypoint node server dist/command/command cron:register:all
docker compose up -d server worker
```

Create one trial workspace through the normal setup flow. Cron registration runs once, before the web and worker processes: the entrypoint otherwise briefly serves health checks from its registration process, which can start the worker before the actual web process and overlap their memory peaks. Redis persists these repeat-job registrations. Re-register after replacing Redis. Do not run `workspace:seed:dev`: even its light mode creates over a thousand synthetic users and consumed excessive memory in this shared Docker VM. The existing deployment has no auto-upgrades.

Set up a free, tailnet-only HTTPS port with Tailscale Serve, preserving every other mapping. Never use public Funnel for this trial. The configured `SERVER_URL` must match the HTTPS origin.

Check `docker compose ps`, `/healthz`, worker logs, and authenticated access over HTTPS. Runtime receipts belong in the ignored `runtime/` directory. Store bootstrap credentials there with mode 0600; never commit credentials or provider data.

Back up the database before schema changes or upgrades:

```sh
docker compose exec -T db pg_dump -U pgc_trial pgc_trial > runtime/trial-backup.sql
```

Stop only this trial with `docker compose stop`. Removing volumes destroys its records; do not use `down --volumes` for routine cleanup. PGC migration schemas, integrations and cutover remain separate reviewed work.
