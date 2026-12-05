# AWS migration — container candidate

This is a non-production migration foundation. Vercel configuration remains unchanged. No AWS resource is created and no deployment or DNS change is triggered.

## Local/staging

Use Node 22, Docker and an isolated PostgreSQL instance. Build:
```sh
docker build -t forged:candidate --build-arg NEXT_PUBLIC_APP_URL=https://staging.example.invalid --build-arg RUNEFORGE_DEPLOY_SHA="$(git rev-parse HEAD)" --build-arg RUNEFORGE_DEPLOY_ENV=staging .
```

Provide required variables through a private environment file outside the Git checkout; use staging credentials and staging DB. The NEXT_PUBLIC_* build args are public only (not secrets). Supply relevant public values at build time.

```sh
APP_IMAGE=forged:candidate APP_ENV_FILE=/secure/staging.env docker compose -f deploy/aws/compose.yaml up -d
curl -fsS 'http://127.0.0.1:3001/api/health'
```

Use the loopback-only port behind a TLS reverse proxy. Check database readiness separately at /api/health?ready=1.
The committed npm lockfile is required.

## AWS rollout gates

- Provision only after budget approval; use tags, budget alerts, encrypted storage, SSM and least-privilege roles.
- Create ECR and an OIDC GitHub role restricted to this repository and protected release environment; use immutable SHA tags/digests, not access keys.
- Deploy an approved digest after CI and readiness checks; preserve the previous digest.
- Keep Vercel production and DNS unchanged until the staging rollout and functional tests pass.
- Backup data and test restoration; use backwards-compatible migrations and separate approval. Image rollback does not reverse DB migrations.
- This workflow verifies candidate image build/startup only; existing project CI is still required.

Preserve production:verify and Alpha release certification. Before production, validate the exact SHA using the original release gate and production-equivalent staging DB; build with RUNEFORGE_DEPLOY_SHA and RUNEFORGE_DEPLOY_ENV=production. Run release:preflight on the target. Keep Ranked and payments disabled unless separately certified. Preserve existing durable S3 configuration.
