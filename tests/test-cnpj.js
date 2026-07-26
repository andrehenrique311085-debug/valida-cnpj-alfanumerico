const CNPJ = require("../cnpj.js");

let failures = 0;
function assert(cond, label) {
  if (cond) {
    console.log("PASS  " + label);
  } else {
    failures++;
    console.log("FAIL  " + label);
  }
}

// Exemplo oficial da Receita Federal (documento "Cálculo do DV do CNPJ Alfanumérico")
assert(CNPJ.checkDigits("12ABC34501DE") === "35", "exemplo oficial 12.ABC.345/01DE → DV 35");
assert(CNPJ.isValid("12.ABC.345/01DE-35"), "exemplo oficial com máscara é válido");
assert(CNPJ.isValid("12abc34501de35"), "minúsculas são normalizadas");
assert(!CNPJ.isValid("12.ABC.345/01DE-36"), "DV errado é inválido");

// CNPJs numéricos reais conhecidos (Banco do Brasil, Petrobras)
assert(CNPJ.isValid("00.000.000/0001-91"), "CNPJ numérico válido (00.000.000/0001-91)");
assert(CNPJ.isValid("33.000.167/0001-01"), "CNPJ numérico válido (33.000.167/0001-01)");
assert(!CNPJ.isValid("00.000.000/0001-92"), "CNPJ numérico com DV errado");

// Regras de rejeição
assert(!CNPJ.isValid(""), "vazio");
assert(!CNPJ.isValid("123"), "curto");
assert(!CNPJ.isValid("11111111111111"), "repetido");
assert(!CNPJ.isValid("12ABC34501DEA5"), "DV com letra é inválido");
assert(CNPJ.validate("12ABC34501DEA5").reason === "dv_not_numeric", "razão: DV não numérico");
assert(!CNPJ.isValid("12ÃBC34501DE35"), "caractere fora de A-Z/0-9");

// Formatação
assert(CNPJ.format("12ABC34501DE35") === "12.ABC.345/01DE-35", "máscara completa");
assert(CNPJ.format("12AB") === "12.AB", "máscara parcial");

// Gerador: 5000 alfanuméricos e 5000 numéricos, todos devem validar
let genOk = true;
for (let i = 0; i < 5000; i++) {
  const a = CNPJ.generate({ alphanumeric: true });
  const n = CNPJ.generate({ alphanumeric: false });
  if (!CNPJ.isValid(a) || !/[A-Z]/.test(a.slice(0, 12))) { genOk = false; console.log("gen alfa falhou:", a); break; }
  if (!CNPJ.isValid(n) || /[A-Z]/.test(n)) { genOk = false; console.log("gen num falhou:", n); break; }
}
assert(genOk, "10.000 CNPJs gerados validam");

// Explain coerente com checkDigits
const ex = CNPJ.explain("12ABC34501DE");
assert(ex && ex.digits === "35" && ex.dv1.sum === 459 && ex.dv2.sum === 424, "explain: somas e DVs corretos");

console.log(failures === 0 ? "\nTodos os testes passaram." : "\n" + failures + " teste(s) falharam.");
process.exit(failures === 0 ? 0 : 1);
