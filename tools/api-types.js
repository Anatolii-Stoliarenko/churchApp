// Generates src/app/core/api/api.schema.ts from the API contract (the file is committed).
// Usage: npm run api:types [-- <path or URL of openapi.yaml/json>]
// Default: the sibling reservation-api checkout.
// The generator runs through npx with its own TypeScript, so it is not a project dependency
// (it requires TypeScript 5, the project uses 6).
const { execSync } = require('child_process');
const path = require('path');

const source = process.argv[2] || path.join(__dirname, '..', '..', 'reservation-api', 'openapi.yaml');
const output = path.join(__dirname, '..', 'src', 'app', 'core', 'api', 'api.schema.ts');

execSync(`npx --yes -p typescript@5 -p openapi-typescript@7 openapi-typescript "${source}" -o "${output}"`, { stdio: 'inherit' });
execSync(`npx prettier --write "${output}" --log-level warn`, { stdio: 'inherit' });
