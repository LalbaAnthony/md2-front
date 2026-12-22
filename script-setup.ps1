Copy-Item ".env.example" ".env"
git config core.hooksPath .githooks
npm ci
npx -y playwright install chromium webkit
docker compose --profile dev up --build --watch
