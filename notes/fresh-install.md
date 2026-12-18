## 1. clone and install

git clone <your-repo-url>
cd aquarium-maintenance-v2
npm install

## 2. create .env.local (it's gitignored, won't come with the clone):

DATABASE_URL="postgresql://postgres:mysecretpassword@localhost:5432/aquariummaintenance"

## 3. start postgres — volume auto-created on first run

docker compose up -d

## 4. create tables + temp data

npm run db:migrate
npm run db:seed

## 5. run the app

npm run dev
