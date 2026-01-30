#!/usr/bin/env node

// principais bibliotecas e modulos
import { execSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import * as readline from "node:readline";

interface TSConfig {
  compilerOptions: {
    target: string;
    module: string;
    rootDir: string;
    outDir: string;
    strict: boolean;
  };
}
interface PackageScripts {
  build: string;
  start: string;
}
type Pkg = {
  scripts?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

const input: readline.Interface = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

/**
 * Gera uma pergunta ao usuario
 *
 * @param pergunta pergunta do sistema ao usuario
 * @returns retorna a resposta do usuario apenas se a perguntar for respondida
 */
function perguntar(pergunta: string): Promise<string> {
  return new Promise<string>(function (resolve) {
    input.question(pergunta, function (resposta) {
      resolve(resposta.trim().toLowerCase());
    });
  });
}

/**
 * Verifica a versao `npm` instalada no sistema do usuario
 */
function verificarNPM(): void {
  try {
    execSync("npm -v", { stdio: "ignore" });
  } catch {
    console.error("NPM não encontrado no sistema. Por favor o instale");
    process.exit(1);
  }
}

/**
 * Compara a versao instalada com a versao minima pedida
 *
 * @param VersaoMin Versao minima do `Node` para rodar essa `CLI`
 * @returns Retorna um valor `boolean` da comparacao da versao do usuario com a versao minima
 */
function verificarVersaoNode(versaoMin: number): boolean {
  const versaoNode = process.version.replace("v", "");
  const versaoUsuario = Number(versaoNode.split(".")[0]);

  return versaoUsuario < versaoMin;
}

/**
 * Verifica se o ambiente esta apto para rodar esse `CLI`
 */
function verificarAmbiente(): void {
  verificarNPM();
  if (verificarVersaoNode(18)) {
    console.error("Node 18+ requerido. Atual: ", process.version);
    process.exit(1);
  }
}

/**
 * Verifica se já existe um arquivo `tsconfig.json` no projeto
 */
function verificarTSConfig(): boolean {
  const arquivo_tsconfig = path.join(process.cwd(), "tsconfig.json");

  return fs.existsSync(arquivo_tsconfig);
}

/**
 * Gera um `tsconfig.json` comum em aplicacoes Node.js
 *
 * @returns retorna um arquivo `tsconfig.json`
 */
function gerarTSConfig(): TSConfig {
  return {
    compilerOptions: {
      target: "es2020",
      module: "commonjs",
      rootDir: "./src",
      outDir: "./dist",
      strict: true,
    },
  };
}

function conteudoPackage(): PackageScripts {
  return {
    build: "tsc",
    start: "node dist/index.js",
  };
}

/**
 * So criara um novo projeto se o usuario confirmar
 *
 * @returns Retorna um valor `boolean`
 */
async function confirmarProjetoTS(): Promise<boolean> {
  const resposta: string = await perguntar(
    "Deseja criar um novo arquivo TS? (y/n): ",
  );

  return (
    resposta === "y" ||
    resposta === "yes" ||
    resposta === "s" ||
    resposta === "sim"
  );
}

/**
 * Gera a estrutura inicial de um projeto TS
 */
function gerarProjetoTS(): void {
  const scripts: PackageScripts = conteudoPackage(); // novo conteudo a ser add
  const caminhoPackageJson: string = path.join(process.cwd(), "package.json");

  // verificar se o `package.json` existe no projeto
  if (!fs.existsSync("package.json")) {
    console.log("Gerando 'package.json'");
    execSync("npm init -y", { stdio: "inherit" });
  }

  let pkgJson: Pkg = {};

  try {
    pkgJson = JSON.parse(fs.readFileSync(caminhoPackageJson, "utf-8")); // `package.json ja existente`
  } catch {
    console.error("'package.json' invalido");
    process.exit(1);
  }

  pkgJson.scripts = {
    ...pkgJson.scripts,
    ...scripts,
  };

  fs.writeFileSync(
    caminhoPackageJson,
    JSON.stringify(pkgJson, null, 2),
    "utf-8",
  );

  console.log("scripts adicionado ao 'package.json'");

  // verificar se o ts ja esta instalado no projeto
  if (!pkgJson.devDependencies?.typescript) {
    execSync("npm install -D typescript", { stdio: "inherit" });
  }

  const tsconfig: TSConfig = gerarTSConfig();

  const caminhoTSConfig: string = path.join(process.cwd(), "tsconfig.json");

  // gerar arquivo `tsconfig.json`
  fs.writeFileSync(caminhoTSConfig, JSON.stringify(tsconfig, null, 2), "utf-8");

  console.log("tsconfig.json criado com sucesso");

  // gerar arquivo `src`
  const pasta_src: string = path.join(process.cwd(), "src");

  // gerar a pasta se ela nao existir no projeto
  if (!fs.existsSync(pasta_src)) {
    fs.mkdirSync(pasta_src, { recursive: true });
  }

  const arquivo_ts: string = path.join(pasta_src, "index.ts");

  // gerar `arquivo.ts` apenas se ele nao existir na pasta `src`
  if (!fs.existsSync(arquivo_ts)) {
    fs.writeFileSync(
      arquivo_ts,
      `// use "npx tsc" para compilar
console.log("Olá Mundo");`,
      "utf-8",
    );
  }
}

async function main(): Promise<void> {
  try {
    verificarAmbiente();
    const verificacao_tsconfig: boolean = verificarTSConfig();
    const ConfirmacaoUsuario: boolean = await confirmarProjetoTS();

    if (!ConfirmacaoUsuario) {
      console.log("Operação cancelada pelo usuario");
      process.exit(1);
    }

    // verificar se o `tsconfig.json` ainda nao existe no projeto
    if (!verificacao_tsconfig) {
      gerarProjetoTS();
    } else {
      console.log("'tsconfig.json' já existe - nenhuma atualização");
    }
  } catch (erro) {
    console.error("Erro ao executar CLI:", erro);
  } finally {
    input.close();
  }
}

main();
