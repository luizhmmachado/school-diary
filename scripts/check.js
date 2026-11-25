const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const requiredFiles = [
  'api/index.js',
  'backend/server.js',
  'supabase/migrations/20261125150000_initial_schema.sql',
  'vercel.json',
];

for (const relativePath of requiredFiles) {
  if (!fs.existsSync(path.join(root, relativePath))) {
    throw new Error(`Arquivo obrigatório ausente: ${relativePath}`);
  }
}

const sourceFiles = [
  'functions.js',
  ...fs.readdirSync(path.join(root, 'backend/config')).map((file) => `backend/config/${file}`),
  ...fs.readdirSync(path.join(root, 'backend/services')).map((file) => `backend/services/${file}`),
];

const legacyReferences = ['railway.app', '@aws-sdk', 'dynamodb'];
for (const relativePath of sourceFiles) {
  const content = fs.readFileSync(path.join(root, relativePath), 'utf8').toLowerCase();
  for (const legacyReference of legacyReferences) {
    if (content.includes(legacyReference)) {
      throw new Error(`Referência legada "${legacyReference}" encontrada em ${relativePath}`);
    }
  }
}

console.log('Verificação de migração concluída.');
