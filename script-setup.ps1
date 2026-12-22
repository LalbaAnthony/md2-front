Copy-Item ".env.example" ".env"
git config core.hooksPath .githooks
npm install
npx -y playwright install chromium webkit
docker compose --profile dev up --build --watch
