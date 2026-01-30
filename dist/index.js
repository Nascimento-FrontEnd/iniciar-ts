#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// principais bibliotecas e modulos
const node_child_process_1 = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const readline = require("node:readline");
const input = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});
/**
 * Gera uma pergunta ao usuario
 *
 * @param pergunta pergunta do sistema ao usuario
 * @returns retorna a resposta do usuario apenas se a perguntar for respondida
 */
function perguntar(pergunta) {
    return new Promise(function (resolve) {
        input.question(pergunta, function (resposta) {
            resolve(resposta.trim().toLowerCase());
        });
    });
}
/**
 * Verifica a versao `npm` instalada no sistema do usuario
 */
function verificarNPM() {
    try {
        (0, node_child_process_1.execSync)("npm -v", { stdio: "ignore" });
    }
    catch {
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
function verificarVersaoNode(versaoMin) {
    const versaoNode = process.version.replace("v", "");
    const versaoUsuario = Number(versaoNode.split(".")[0]);
    return versaoUsuario < versaoMin;
}
/**
 * Verifica se o ambiente esta apto para rodar esse `CLI`
 */
function verificarAmbiente() {
    verificarNPM();
    if (verificarVersaoNode(18)) {
        console.error("Node 18+ requerido. Atual: ", process.version);
        process.exit(1);
    }
}
/**
 * Verifica se já existe um arquivo `tsconfig.json` no projeto
 */
function verificarTSConfig() {
    const arquivo_tsconfig = path.join(process.cwd(), "tsconfig.json");
    return fs.existsSync(arquivo_tsconfig);
}
/**
 * Gera um `tsconfig.json` comum em aplicacoes Node.js
 *
 * @returns retorna um arquivo `tsconfig.json`
 */
function gerarTSConfig() {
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
function conteudoPackage() {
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
async function confirmarProjetoTS() {
    const resposta = await perguntar("Deseja criar um novo arquivo TS? (y/n): ");
    return (resposta === "y" ||
        resposta === "yes" ||
        resposta === "s" ||
        resposta === "sim");
}
/**
 * Gera a estrutura inicial de um projeto TS
 */
function gerarProjetoTS() {
    const scripts = conteudoPackage(); // novo conteudo a ser add
    const caminhoPackageJson = path.join(process.cwd(), "package.json");
    // verificar se o `package.json` existe no projeto
    if (!fs.existsSync("package.json")) {
        console.log("Gerando 'package.json'");
        (0, node_child_process_1.execSync)("npm init -y", { stdio: "inherit" });
    }
    let pkgJson = {};
    try {
        pkgJson = JSON.parse(fs.readFileSync(caminhoPackageJson, "utf-8")); // `package.json ja existente`
    }
    catch {
        console.error("'package.json' invalido");
        process.exit(1);
    }
    pkgJson.scripts = {
        ...pkgJson.scripts,
        ...scripts,
    };
    fs.writeFileSync(caminhoPackageJson, JSON.stringify(pkgJson, null, 2), "utf-8");
    console.log("scripts adicionado ao 'package.json'");
    // verificar se o ts ja esta instalado no projeto
    if (!pkgJson.devDependencies?.typescript) {
        (0, node_child_process_1.execSync)("npm install -D typescript", { stdio: "inherit" });
    }
    const tsconfig = gerarTSConfig();
    const caminhoTSConfig = path.join(process.cwd(), "tsconfig.json");
    // gerar arquivo `tsconfig.json`
    fs.writeFileSync(caminhoTSConfig, JSON.stringify(tsconfig, null, 2), "utf-8");
    console.log("tsconfig.json criado com sucesso");
    // gerar arquivo `src`
    const pasta_src = path.join(process.cwd(), "src");
    // gerar a pasta se ela nao existir no projeto
    if (!fs.existsSync(pasta_src)) {
        fs.mkdirSync(pasta_src, { recursive: true });
    }
    const arquivo_ts = path.join(pasta_src, "index.ts");
    // gerar `arquivo.ts` apenas se ele nao existir na pasta `src`
    if (!fs.existsSync(arquivo_ts)) {
        fs.writeFileSync(arquivo_ts, `// use "npx tsc" para compilar
console.log("Olá Mundo");`, "utf-8");
    }
}
async function main() {
    try {
        verificarAmbiente();
        const verificacao_tsconfig = verificarTSConfig();
        const ConfirmacaoUsuario = await confirmarProjetoTS();
        if (!ConfirmacaoUsuario) {
            console.log("Operação cancelada pelo usuario");
            process.exit(1);
        }
        // verificar se o `tsconfig.json` ainda nao existe no projeto
        if (!verificacao_tsconfig) {
            gerarProjetoTS();
        }
        else {
            console.log("'tsconfig.json' já existe - nenhuma atualização");
        }
    }
    catch (erro) {
        console.error("Erro ao executar CLI:", erro);
    }
    finally {
        input.close();
    }
}
main();
