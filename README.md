# Campus Q&A

授業・課外活動などの疑問を投稿し、学生同士で回答を共有するQ&Aアプリです。3Q最終課題の必須機能（CRUD、回答、検索、カテゴリ絞り込み、PostgreSQL永続化）を実装しています。

## 起動手順

1. PostgreSQLを起動し、`qna_app` データベースを作成する。
   ```bash
   createdb -U <PostgreSQLユーザー名> qna_app
   ```
2. `.env.example` を `.env` にコピーし、`DATABASE_URL`を自分の環境に合わせる。
3. `npm install`
4. `npx prisma generate`
5. `npx prisma migrate dev --name init`
6. `npm start` → http://localhost:3000

`DATABASE_URL`で指定したデータベースが存在しない場合、画面にDB接続エラーが表示されます。PostgreSQLが起動していること、データベース名・ユーザー名・ポートが`.env`と一致していることを確認してください。

## Vercelへのデプロイ

`api/index.js`をVercelのエントリーポイントとして使うServerless Functions構成です。VercelのStorageでNeon/Prisma Postgresを作成してプロジェクトに接続し、連携で作成される`DATABASE_URL`をPrismaが使用します。GitHubの`main`ブランチをVercelにImportすると自動デプロイされます。

## Renderへのデプロイ

`render.yaml`を使うと、WebサービスとPostgreSQLをまとめて作成できます。RenderでGitHubリポジトリを接続し、`Nishiki-2480/3q_final`を選択してBlueprintとしてデプロイしてください。本番起動時に`prisma migrate deploy`が実行されます。

質問削除時は、Prismaの `onDelete: Cascade` により関連回答もDBから削除されます。サーバー側でも必須項目を検証しています。
