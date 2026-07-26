/*
 * Biblioteca de validação e geração de CNPJ (numérico e alfanumérico).
 *
 * Regras conforme Receita Federal (IN RFB nº 2.229/2024):
 *  - 14 posições: 12 primeiras (raiz + ordem) podem conter dígitos 0-9 e letras A-Z;
 *    as 2 últimas (dígitos verificadores) são sempre numéricas.
 *  - Valor de cada caractere para o cálculo do DV = código ASCII - 48
 *    ('0'-'9' → 0-9, 'A'-'Z' → 17-42).
 *  - DV por módulo 11 com os mesmos pesos do CNPJ tradicional.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.CNPJ = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var VALID_CHARS = /^[0-9A-Z]{12}[0-9]{2}$/;
  var WEIGHTS_DV1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  var WEIGHTS_DV2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

  // Remove máscara (pontos, barra, hífen, espaços) e normaliza para maiúsculas.
  function strip(value) {
    return String(value || "").toUpperCase().replace(/[.\-\/\s]/g, "");
  }

  function charValue(ch) {
    return ch.charCodeAt(0) - 48;
  }

  function calcDigit(base, weights) {
    var sum = 0;
    for (var i = 0; i < weights.length; i++) {
      sum += charValue(base[i]) * weights[i];
    }
    var remainder = sum % 11;
    return remainder < 2 ? 0 : 11 - remainder;
  }

  // Calcula os dois DVs para uma base de 12 caracteres. Retorna string "DD".
  function checkDigits(base12) {
    var dv1 = calcDigit(base12, WEIGHTS_DV1);
    var dv2 = calcDigit(base12 + dv1, WEIGHTS_DV2);
    return String(dv1) + String(dv2);
  }

  /*
   * Valida um CNPJ (com ou sem máscara). Retorna um objeto com o diagnóstico:
   * { valid, reason, stripped, formatted, isAlphanumeric, expectedDigits }
   */
  function validate(value) {
    var stripped = strip(value);
    var result = {
      valid: false,
      reason: null,
      stripped: stripped,
      formatted: null,
      isAlphanumeric: false,
      expectedDigits: null,
    };

    if (!stripped) {
      result.reason = "empty";
      return result;
    }
    if (stripped.length !== 14) {
      result.reason = "length";
      return result;
    }
    if (!VALID_CHARS.test(stripped)) {
      result.reason = /[0-9A-Z]{14}/.test(stripped) ? "dv_not_numeric" : "invalid_chars";
      return result;
    }
    if (/^(.)\1{13}$/.test(stripped)) {
      result.reason = "repeated";
      return result;
    }

    result.isAlphanumeric = /[A-Z]/.test(stripped);
    result.expectedDigits = checkDigits(stripped.slice(0, 12));

    if (stripped.slice(12) !== result.expectedDigits) {
      result.reason = "check_digits";
      return result;
    }

    result.valid = true;
    result.formatted = format(stripped);
    return result;
  }

  function isValid(value) {
    return validate(value).valid;
  }

  // Aplica a máscara XX.XXX.XXX/XXXX-XX (aceita entrada parcial).
  function format(value) {
    var s = strip(value).slice(0, 14);
    var out = "";
    for (var i = 0; i < s.length; i++) {
      if (i === 2 || i === 5) out += ".";
      if (i === 8) out += "/";
      if (i === 12) out += "-";
      out += s[i];
    }
    return out;
  }

  /*
   * Gera um CNPJ válido para testes.
   * options.alphanumeric: true → raiz com letras (padrão), false → só dígitos.
   * options.branch: número da ordem/filial (padrão "0001").
   */
  function generate(options) {
    var opts = options || {};
    var alphanumeric = opts.alphanumeric !== false;
    var digits = "0123456789";
    var pool = alphanumeric ? digits + "ABCDEFGHIJKLMNOPQRSTUVWXYZ" : digits;
    var root8 = "";
    for (var i = 0; i < 8; i++) {
      root8 += pool[Math.floor(Math.random() * pool.length)];
    }
    // Garante ao menos uma letra quando alfanumérico for solicitado.
    if (alphanumeric && !/[A-Z]/.test(root8)) {
      var letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
      var pos = Math.floor(Math.random() * 8);
      root8 = root8.slice(0, pos) + letters[Math.floor(Math.random() * 26)] + root8.slice(pos + 1);
    }
    var branch = String(opts.branch == null ? "0001" : opts.branch).padStart(4, "0").slice(-4);
    var base12 = root8 + branch;
    return base12 + checkDigits(base12);
  }

  /*
   * Retorna o passo a passo do cálculo dos DVs para exibição didática.
   */
  function explain(value) {
    var stripped = strip(value);
    if (stripped.length < 12) return null;
    var base12 = stripped.slice(0, 12);
    if (!/^[0-9A-Z]{12}$/.test(base12)) return null;

    function steps(base, weights) {
      var rows = [];
      var sum = 0;
      for (var i = 0; i < weights.length; i++) {
        var v = charValue(base[i]);
        rows.push({ char: base[i], value: v, weight: weights[i], product: v * weights[i] });
        sum += v * weights[i];
      }
      var remainder = sum % 11;
      return { rows: rows, sum: sum, remainder: remainder, digit: remainder < 2 ? 0 : 11 - remainder };
    }

    var dv1 = steps(base12, WEIGHTS_DV1);
    var dv2 = steps(base12 + dv1.digit, WEIGHTS_DV2);
    return { base: base12, dv1: dv1, dv2: dv2, digits: String(dv1.digit) + String(dv2.digit) };
  }

  return {
    strip: strip,
    format: format,
    checkDigits: checkDigits,
    validate: validate,
    isValid: isValid,
    generate: generate,
    explain: explain,
  };
});
