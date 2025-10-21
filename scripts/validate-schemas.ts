#!/usr/bin/env tsx

/**
 * Schema Validation Script
 * 
 * Validates sample JSON files against their corresponding schemas
 */

import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const docPackRoot = join(__dirname, '..', '..', 'arsenal-mcp-doc-pack');

const ajv = new Ajv({ strict: false });

interface ValidationResult {
  method: string;
  type: 'request' | 'response';
  valid: boolean;
  errors?: string[];
}

async function validateSample(
  method: string,
  type: 'request' | 'response'
): Promise<ValidationResult> {
  try {
    // Load schema
    const schemaFileName =
      type === 'request'
        ? `${method}.params.json`
        : `${method}.result.json`;
    const schemaPath = join(docPackRoot, 'schemas', schemaFileName);
    const schemaData = await readFile(schemaPath, 'utf-8');
    const schema = JSON.parse(schemaData);

    // Load sample
    const sampleFileName =
      type === 'request' ? `${method}.req.json` : `${method}.res.json`;
    const samplePath = join(docPackRoot, 'samples', sampleFileName);
    const sampleData = await readFile(samplePath, 'utf-8');
    const sample = JSON.parse(sampleData);

    // Extract the relevant part for validation
    const dataToValidate = type === 'request' ? sample.params : sample.result;

    // Validate
    const validate = ajv.compile(schema);
    const valid = validate(dataToValidate);

    return {
      method,
      type,
      valid,
      errors: valid ? undefined : validate.errors?.map((e) => `${e.instancePath} ${e.message}`),
    };
  } catch (error) {
    return {
      method,
      type,
      valid: false,
      errors: [error instanceof Error ? error.message : String(error)],
    };
  }
}

async function main(): Promise<void> {
  console.log('Validating JSON schemas against samples...\n');

  const methods = ['search', 'get', 'compose', 'pack', 'index.rebuild'];
  const results: ValidationResult[] = [];

  for (const method of methods) {
    const reqResult = await validateSample(method, 'request');
    results.push(reqResult);

    const resResult = await validateSample(method, 'response');
    results.push(resResult);
  }

  // Print results
  let allValid = true;
  for (const result of results) {
    const status = result.valid ? '✓' : '✗';
    const label = result.type === 'request' ? 'params' : 'result';
    console.log(`${status} ${result.method} (${label})`);

    if (!result.valid && result.errors) {
      result.errors.forEach((err) => console.log(`  - ${err}`));
      allValid = false;
    }
  }

  console.log();
  if (allValid) {
    console.log('✓ All schemas valid!');
    process.exit(0);
  } else {
    console.log('✗ Some schemas failed validation');
    process.exit(1);
  }
}

main().catch((error: Error) => {
  console.error('Fatal error:', error.message);
  process.exit(1);
});
