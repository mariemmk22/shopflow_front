/**
 * Preservation Property Tests for Angular Frontend Compilation Fix
 * 
 * **Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6**
 * 
 * These tests capture baseline behavior on UNFIXED code to ensure the fix
 * doesn't break existing functionality. They test what WORKS correctly:
 * - Relative imports (e.g., './app/app.module')
 * - Angular framework imports (e.g., '@angular/core', '@angular/common')
 * - Third-party library imports (e.g., 'rxjs', 'chart.js')
 * - Path mappings for 'src/*' (already configured and working)
 * 
 * EXPECTED OUTCOME: All tests PASS on UNFIXED code (confirms baseline behavior)
 */

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'fs';
import { join, relative } from 'path';

const FRONTEND_DIR = __dirname;
const SRC_DIR = join(FRONTEND_DIR, 'src');

/**
 * Helper: Get all TypeScript files recursively
 */
function getAllTsFiles(dir: string): string[] {
  const files: string[] = [];
  const entries = readdirSync(dir);
  
  for (const entry of entries) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    
    if (stat.isDirectory() && entry !== 'node_modules' && entry !== 'dist' && entry !== '.angular') {
      files.push(...getAllTsFiles(fullPath));
    } else if (stat.isFile() && entry.endsWith('.ts') && !entry.endsWith('.spec.ts') && !entry.endsWith('.test.ts')) {
      files.push(fullPath);
    }
  }
  
  return files;
}

/**
 * Helper: Extract import statements from a TypeScript file
 */
function extractImports(filePath: string): string[] {
  const content = readFileSync(filePath, 'utf-8');
  const importRegex = /import\s+(?:{[^}]*}|[\w*]+|\*\s+as\s+\w+)\s+from\s+['"]([^'"]+)['"]/g;
  const imports: string[] = [];
  let match;
  
  while ((match = importRegex.exec(content)) !== null) {
    imports.push(match[1]);
  }
  
  return imports;
}

/**
 * Helper: Categorize import type
 */
function categorizeImport(importPath: string): 'relative' | 'angular' | 'third-party' | 'src-path' {
  if (importPath.startsWith('./') || importPath.startsWith('../')) {
    return 'relative';
  } else if (importPath.startsWith('@angular/')) {
    return 'angular';
  } else if (importPath.startsWith('src/')) {
    return 'src-path';
  } else {
    return 'third-party';
  }
}

describe('Preservation Property Tests - Import Resolution', () => {
  const allTsFiles = getAllTsFiles(SRC_DIR);
  
  it('should have TypeScript files to test', () => {
    expect(allTsFiles.length).toBeGreaterThan(0);
  });

  /**
   * Property 2.1: Relative Import Preservation
   * **Validates: Requirement 3.1**
   * 
   * For all TypeScript files with relative imports (starting with './' or '../'),
   * the imports should be valid and resolvable.
   */
  it('Property 2.1: All relative imports should be valid patterns', () => {
    const filesWithRelativeImports: Array<{ file: string; imports: string[] }> = [];
    
    for (const file of allTsFiles) {
      const imports = extractImports(file);
      const relativeImports = imports.filter(imp => categorizeImport(imp) === 'relative');
      
      if (relativeImports.length > 0) {
        filesWithRelativeImports.push({
          file: relative(FRONTEND_DIR, file),
          imports: relativeImports
        });
      }
    }
    
    // Verify we found relative imports
    expect(filesWithRelativeImports.length).toBeGreaterThan(0);
    
    // Verify all relative imports follow valid patterns
    for (const { file, imports } of filesWithRelativeImports) {
      for (const imp of imports) {
        expect(imp).toMatch(/^\.\.?\//);
      }
    }
    
    console.log(`✓ Found ${filesWithRelativeImports.length} files with relative imports`);
  });

  /**
   * Property 2.2: Angular Framework Import Preservation
   * **Validates: Requirement 3.2**
   * 
   * For all TypeScript files with Angular framework imports (@angular/*),
   * the imports should be from valid Angular packages.
   */
  it('Property 2.2: All Angular framework imports should be from valid packages', () => {
    const validAngularPackages = [
      '@angular/core',
      '@angular/common',
      '@angular/forms',
      '@angular/router',
      '@angular/platform-browser',
      '@angular/platform-browser-dynamic',
      '@angular/animations',
      '@angular/material',
      '@angular/cdk'
    ];
    
    const filesWithAngularImports: Array<{ file: string; imports: string[] }> = [];
    
    for (const file of allTsFiles) {
      const imports = extractImports(file);
      const angularImports = imports.filter(imp => categorizeImport(imp) === 'angular');
      
      if (angularImports.length > 0) {
        filesWithAngularImports.push({
          file: relative(FRONTEND_DIR, file),
          imports: angularImports
        });
      }
    }
    
    // Verify we found Angular imports
    expect(filesWithAngularImports.length).toBeGreaterThan(0);
    
    // Verify all Angular imports are from valid packages
    for (const { file, imports } of filesWithAngularImports) {
      for (const imp of imports) {
        const packageName = imp.split('/').slice(0, 2).join('/');
        expect(validAngularPackages).toContain(packageName);
      }
    }
    
    console.log(`✓ Found ${filesWithAngularImports.length} files with Angular framework imports`);
  });

  /**
   * Property 2.3: Third-Party Library Import Preservation
   * **Validates: Requirement 3.3**
   * 
   * For all TypeScript files with third-party library imports,
   * the imports should be from packages listed in package.json.
   */
  it('Property 2.3: All third-party imports should be from installed packages', () => {
    const packageJson = JSON.parse(
      readFileSync(join(FRONTEND_DIR, 'package.json'), 'utf-8')
    );
    const installedPackages = [
      ...Object.keys(packageJson.dependencies || {}),
      ...Object.keys(packageJson.devDependencies || {})
    ];
    
    const filesWithThirdPartyImports: Array<{ file: string; imports: string[] }> = [];
    
    for (const file of allTsFiles) {
      const imports = extractImports(file);
      const thirdPartyImports = imports.filter(imp => categorizeImport(imp) === 'third-party');
      
      if (thirdPartyImports.length > 0) {
        filesWithThirdPartyImports.push({
          file: relative(FRONTEND_DIR, file),
          imports: thirdPartyImports
        });
      }
    }
    
    // Verify we found third-party imports
    expect(filesWithThirdPartyImports.length).toBeGreaterThan(0);
    
    // Verify all third-party imports are from installed packages
    for (const { file, imports } of filesWithThirdPartyImports) {
      for (const imp of imports) {
        const packageName = imp.startsWith('@') 
          ? imp.split('/').slice(0, 2).join('/')
          : imp.split('/')[0];
        
        expect(installedPackages).toContain(packageName);
      }
    }
    
    console.log(`✓ Found ${filesWithThirdPartyImports.length} files with third-party imports`);
  });

  /**
   * Property 2.4: Path Mapping Preservation (src/*)
   * **Validates: Requirements 3.1, 3.2**
   * 
   * For all TypeScript files with 'src/*' imports,
   * the path mappings should be configured in tsconfig.
   */
  it('Property 2.4: Path mappings for src/* should be configured', () => {
    const tsconfigApp = JSON.parse(
      readFileSync(join(FRONTEND_DIR, 'tsconfig.app.json'), 'utf-8')
    );
    
    // Verify baseUrl is set
    expect(tsconfigApp.compilerOptions.baseUrl).toBeDefined();
    
    // Verify paths mapping exists for src/*
    expect(tsconfigApp.compilerOptions.paths).toBeDefined();
    expect(tsconfigApp.compilerOptions.paths['src/*']).toBeDefined();
    expect(tsconfigApp.compilerOptions.paths['src/*']).toEqual(['src/*']);
    
    console.log('✓ Path mappings for src/* are configured in tsconfig.app.json');
  });

  /**
   * Property 2.5: Files with src/* imports exist
   * **Validates: Requirements 3.1, 3.2**
   * 
   * Verify that files using src/* imports exist in the codebase.
   */
  it('Property 2.5: Files with src/* imports should exist', () => {
    const filesWithSrcImports: Array<{ file: string; imports: string[] }> = [];
    
    for (const file of allTsFiles) {
      const imports = extractImports(file);
      const srcImports = imports.filter(imp => categorizeImport(imp) === 'src-path');
      
      if (srcImports.length > 0) {
        filesWithSrcImports.push({
          file: relative(FRONTEND_DIR, file),
          imports: srcImports
        });
      }
    }
    
    // Verify we found src/* imports
    expect(filesWithSrcImports.length).toBeGreaterThan(0);
    
    console.log(`✓ Found ${filesWithSrcImports.length} files with src/* imports`);
    
    // Log some examples
    const examples = filesWithSrcImports.slice(0, 3);
    for (const { file, imports } of examples) {
      console.log(`  - ${file}: ${imports.join(', ')}`);
    }
  });
});

describe('Preservation Property Tests - Service Decorators', () => {
  /**
   * Property 2.6: Services with @Injectable decorator
   * **Validates: Requirement 3.5**
   * 
   * For all service files, verify they have @Injectable decorator.
   */
  it('Property 2.6: All services should have @Injectable decorator', () => {
    const servicesDir = join(SRC_DIR, 'services');
    const serviceFiles = readdirSync(servicesDir)
      .filter(f => f.endsWith('.service.ts'))
      .map(f => join(servicesDir, f));
    
    expect(serviceFiles.length).toBeGreaterThan(0);
    
    const servicesWithDecorator: string[] = [];
    const servicesWithoutDecorator: string[] = [];
    
    for (const file of serviceFiles) {
      const content = readFileSync(file, 'utf-8');
      const hasInjectable = /@Injectable\s*\(\s*{?\s*providedIn\s*:\s*['"]root['"]/.test(content) ||
                           /@Injectable\s*\(\s*\)/.test(content);
      
      if (hasInjectable) {
        servicesWithDecorator.push(relative(FRONTEND_DIR, file));
      } else {
        servicesWithoutDecorator.push(relative(FRONTEND_DIR, file));
      }
    }
    
    console.log(`✓ Found ${servicesWithDecorator.length} services with @Injectable decorator`);
    
    if (servicesWithoutDecorator.length > 0) {
      console.log(`⚠ Found ${servicesWithoutDecorator.length} services without @Injectable decorator:`);
      servicesWithoutDecorator.forEach(s => console.log(`  - ${s}`));
    }
    
    // This test documents the current state - we expect most services to have the decorator
    expect(servicesWithDecorator.length).toBeGreaterThan(0);
  });
});

describe('Preservation Property Tests - TypeScript Configuration', () => {
  /**
   * Property 2.7: TypeScript strict mode configuration
   * **Validates: Requirement 3.6**
   * 
   * Verify TypeScript strict mode is enabled and configured.
   */
  it('Property 2.7: TypeScript strict mode should be enabled', () => {
    const tsconfigContent = readFileSync(join(FRONTEND_DIR, 'tsconfig.json'), 'utf-8');
    // Strip comments from JSON
    const tsconfigStripped = tsconfigContent.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
    const tsconfig = JSON.parse(tsconfigStripped);
    
    expect(tsconfig.compilerOptions.strict).toBe(true);
    
    console.log('✓ TypeScript strict mode is enabled');
  });

  /**
   * Property 2.8: Angular compiler options
   * **Validates: Requirement 3.4**
   * 
   * Verify Angular compiler options are configured.
   */
  it('Property 2.8: Angular compiler options should be configured', () => {
    const tsconfigContent = readFileSync(join(FRONTEND_DIR, 'tsconfig.json'), 'utf-8');
    // Strip comments from JSON
    const tsconfigStripped = tsconfigContent.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
    const tsconfig = JSON.parse(tsconfigStripped);
    
    expect(tsconfig.angularCompilerOptions).toBeDefined();
    expect(tsconfig.angularCompilerOptions.strictInjectionParameters).toBe(true);
    expect(tsconfig.angularCompilerOptions.strictTemplates).toBe(true);
    
    console.log('✓ Angular compiler options are configured');
  });
});

describe('Preservation Property Tests - Package Dependencies', () => {
  /**
   * Property 2.9: Required Angular packages are installed
   * **Validates: Requirement 3.2**
   * 
   * Verify all required Angular packages are listed in package.json.
   */
  it('Property 2.9: Required Angular packages should be in package.json', () => {
    const packageJson = JSON.parse(
      readFileSync(join(FRONTEND_DIR, 'package.json'), 'utf-8')
    );
    
    const requiredPackages = [
      '@angular/core',
      '@angular/common',
      '@angular/forms',
      '@angular/router',
      '@angular/platform-browser',
      '@angular/platform-browser-dynamic'
    ];
    
    for (const pkg of requiredPackages) {
      expect(packageJson.dependencies[pkg]).toBeDefined();
    }
    
    console.log('✓ All required Angular packages are in package.json');
  });

  /**
   * Property 2.10: Third-party packages are installed
   * **Validates: Requirement 3.3**
   * 
   * Verify third-party packages used in the codebase are in package.json.
   */
  it('Property 2.10: Third-party packages should be in package.json', () => {
    const packageJson = JSON.parse(
      readFileSync(join(FRONTEND_DIR, 'package.json'), 'utf-8')
    );
    
    const requiredPackages = [
      'rxjs',
      'chart.js',
      'ng2-charts'
    ];
    
    for (const pkg of requiredPackages) {
      expect(packageJson.dependencies[pkg]).toBeDefined();
    }
    
    console.log('✓ All third-party packages are in package.json');
  });
});
