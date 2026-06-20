import { ipcMain, app, BrowserWindow } from "electron";
import { fileURLToPath } from "node:url";
import path from "node:path";
import require$$0$3 from "events";
import require$$1 from "util/types";
import require$$2 from "util";
import require$$0 from "crypto";
import require$$0$2 from "dns";
import require$$0$1 from "fs";
import require$$0$4 from "net";
import require$$1$1 from "tls";
import require$$0$6 from "path";
import require$$0$5 from "stream";
import require$$1$2 from "string_decoder";
import require$$1$3 from "assert";
var commonjsGlobal = typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : typeof self !== "undefined" ? self : {};
function getDefaultExportFromCjs(x) {
  return x && x.__esModule && Object.prototype.hasOwnProperty.call(x, "default") ? x["default"] : x;
}
var lib$1 = { exports: {} };
var defaults$3 = { exports: {} };
var pgTypes = {};
var postgresArray = {};
postgresArray.parse = function(source, transform) {
  return new ArrayParser(source, transform).parse();
};
class ArrayParser {
  constructor(source, transform) {
    this.source = source;
    this.transform = transform || identity;
    this.position = 0;
    this.entries = [];
    this.recorded = [];
    this.dimension = 0;
  }
  isEof() {
    return this.position >= this.source.length;
  }
  nextCharacter() {
    var character = this.source[this.position++];
    if (character === "\\") {
      return {
        value: this.source[this.position++],
        escaped: true
      };
    }
    return {
      value: character,
      escaped: false
    };
  }
  record(character) {
    this.recorded.push(character);
  }
  newEntry(includeEmpty) {
    var entry;
    if (this.recorded.length > 0 || includeEmpty) {
      entry = this.recorded.join("");
      if (entry === "NULL" && !includeEmpty) {
        entry = null;
      }
      if (entry !== null) entry = this.transform(entry);
      this.entries.push(entry);
      this.recorded = [];
    }
  }
  consumeDimensions() {
    if (this.source[0] === "[") {
      while (!this.isEof()) {
        var char = this.nextCharacter();
        if (char.value === "=") break;
      }
    }
  }
  parse(nested) {
    var character, parser2, quote;
    this.consumeDimensions();
    while (!this.isEof()) {
      character = this.nextCharacter();
      if (character.value === "{" && !quote) {
        this.dimension++;
        if (this.dimension > 1) {
          parser2 = new ArrayParser(this.source.substr(this.position - 1), this.transform);
          this.entries.push(parser2.parse(true));
          this.position += parser2.position - 2;
        }
      } else if (character.value === "}" && !quote) {
        this.dimension--;
        if (!this.dimension) {
          this.newEntry();
          if (nested) return this.entries;
        }
      } else if (character.value === '"' && !character.escaped) {
        if (quote) this.newEntry(true);
        quote = !quote;
      } else if (character.value === "," && !quote) {
        this.newEntry();
      } else {
        this.record(character.value);
      }
    }
    if (this.dimension !== 0) {
      throw new Error("array dimension not balanced");
    }
    return this.entries;
  }
}
function identity(value) {
  return value;
}
var array$1 = postgresArray;
var arrayParser$2 = {
  create: function(source, transform) {
    return {
      parse: function() {
        return array$1.parse(source, transform);
      }
    };
  }
};
var DATE_TIME = /(\d{1,})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})(\.\d{1,})?.*?( BC)?$/;
var DATE = /^(\d{1,})-(\d{2})-(\d{2})( BC)?$/;
var TIME_ZONE = /([Z+-])(\d{2})?:?(\d{2})?:?(\d{2})?/;
var INFINITY = /^-?infinity$/;
var postgresDate = function parseDate(isoDate) {
  if (INFINITY.test(isoDate)) {
    return Number(isoDate.replace("i", "I"));
  }
  var matches = DATE_TIME.exec(isoDate);
  if (!matches) {
    return getDate(isoDate) || null;
  }
  var isBC = !!matches[8];
  var year = parseInt(matches[1], 10);
  if (isBC) {
    year = bcYearToNegativeYear(year);
  }
  var month = parseInt(matches[2], 10) - 1;
  var day = matches[3];
  var hour = parseInt(matches[4], 10);
  var minute = parseInt(matches[5], 10);
  var second = parseInt(matches[6], 10);
  var ms = matches[7];
  ms = ms ? 1e3 * parseFloat(ms) : 0;
  var date;
  var offset = timeZoneOffset(isoDate);
  if (offset != null) {
    date = new Date(Date.UTC(year, month, day, hour, minute, second, ms));
    if (is0To99(year)) {
      date.setUTCFullYear(year);
    }
    if (offset !== 0) {
      date.setTime(date.getTime() - offset);
    }
  } else {
    date = new Date(year, month, day, hour, minute, second, ms);
    if (is0To99(year)) {
      date.setFullYear(year);
    }
  }
  return date;
};
function getDate(isoDate) {
  var matches = DATE.exec(isoDate);
  if (!matches) {
    return;
  }
  var year = parseInt(matches[1], 10);
  var isBC = !!matches[4];
  if (isBC) {
    year = bcYearToNegativeYear(year);
  }
  var month = parseInt(matches[2], 10) - 1;
  var day = matches[3];
  var date = new Date(year, month, day);
  if (is0To99(year)) {
    date.setFullYear(year);
  }
  return date;
}
function timeZoneOffset(isoDate) {
  if (isoDate.endsWith("+00")) {
    return 0;
  }
  var zone = TIME_ZONE.exec(isoDate.split(" ")[1]);
  if (!zone) return;
  var type = zone[1];
  if (type === "Z") {
    return 0;
  }
  var sign = type === "-" ? -1 : 1;
  var offset = parseInt(zone[2], 10) * 3600 + parseInt(zone[3] || 0, 10) * 60 + parseInt(zone[4] || 0, 10);
  return offset * sign * 1e3;
}
function bcYearToNegativeYear(year) {
  return -(year - 1);
}
function is0To99(num) {
  return num >= 0 && num < 100;
}
var mutable = extend$1;
var hasOwnProperty = Object.prototype.hasOwnProperty;
function extend$1(target) {
  for (var i = 1; i < arguments.length; i++) {
    var source = arguments[i];
    for (var key in source) {
      if (hasOwnProperty.call(source, key)) {
        target[key] = source[key];
      }
    }
  }
  return target;
}
var extend = mutable;
var postgresInterval = PostgresInterval;
function PostgresInterval(raw) {
  if (!(this instanceof PostgresInterval)) {
    return new PostgresInterval(raw);
  }
  extend(this, parse$4(raw));
}
var properties = ["seconds", "minutes", "hours", "days", "months", "years"];
PostgresInterval.prototype.toPostgres = function() {
  var filtered = properties.filter(this.hasOwnProperty, this);
  if (this.milliseconds && filtered.indexOf("seconds") < 0) {
    filtered.push("seconds");
  }
  if (filtered.length === 0) return "0";
  return filtered.map(function(property) {
    var value = this[property] || 0;
    if (property === "seconds" && this.milliseconds) {
      value = (value + this.milliseconds / 1e3).toFixed(6).replace(/\.?0+$/, "");
    }
    return value + " " + property;
  }, this).join(" ");
};
var propertiesISOEquivalent = {
  years: "Y",
  months: "M",
  days: "D",
  hours: "H",
  minutes: "M",
  seconds: "S"
};
var dateProperties = ["years", "months", "days"];
var timeProperties = ["hours", "minutes", "seconds"];
PostgresInterval.prototype.toISOString = PostgresInterval.prototype.toISO = function() {
  var datePart = dateProperties.map(buildProperty, this).join("");
  var timePart = timeProperties.map(buildProperty, this).join("");
  return "P" + datePart + "T" + timePart;
  function buildProperty(property) {
    var value = this[property] || 0;
    if (property === "seconds" && this.milliseconds) {
      value = (value + this.milliseconds / 1e3).toFixed(6).replace(/0+$/, "");
    }
    return value + propertiesISOEquivalent[property];
  }
};
var NUMBER = "([+-]?\\d+)";
var YEAR = NUMBER + "\\s+years?";
var MONTH = NUMBER + "\\s+mons?";
var DAY = NUMBER + "\\s+days?";
var TIME = "([+-])?([\\d]*):(\\d\\d):(\\d\\d)\\.?(\\d{1,6})?";
var INTERVAL = new RegExp([YEAR, MONTH, DAY, TIME].map(function(regexString) {
  return "(" + regexString + ")?";
}).join("\\s*"));
var positions = {
  years: 2,
  months: 4,
  days: 6,
  hours: 9,
  minutes: 10,
  seconds: 11,
  milliseconds: 12
};
var negatives = ["hours", "minutes", "seconds", "milliseconds"];
function parseMilliseconds(fraction) {
  var microseconds = fraction + "000000".slice(fraction.length);
  return parseInt(microseconds, 10) / 1e3;
}
function parse$4(interval) {
  if (!interval) return {};
  var matches = INTERVAL.exec(interval);
  var isNegative = matches[8] === "-";
  return Object.keys(positions).reduce(function(parsed, property) {
    var position = positions[property];
    var value = matches[position];
    if (!value) return parsed;
    value = property === "milliseconds" ? parseMilliseconds(value) : parseInt(value, 10);
    if (!value) return parsed;
    if (isNegative && ~negatives.indexOf(property)) {
      value *= -1;
    }
    parsed[property] = value;
    return parsed;
  }, {});
}
var bufferFrom = Buffer.from || Buffer;
var postgresBytea = function parseBytea(input) {
  if (/^\\x/.test(input)) {
    return bufferFrom(input.substr(2), "hex");
  }
  var output = "";
  var i = 0;
  while (i < input.length) {
    if (input[i] !== "\\") {
      output += input[i];
      ++i;
    } else {
      if (/[0-7]{3}/.test(input.substr(i + 1, 3))) {
        output += String.fromCharCode(parseInt(input.substr(i + 1, 3), 8));
        i += 4;
      } else {
        var backslashes = 1;
        while (i + backslashes < input.length && input[i + backslashes] === "\\") {
          backslashes++;
        }
        for (var k = 0; k < Math.floor(backslashes / 2); ++k) {
          output += "\\";
        }
        i += Math.floor(backslashes / 2) * 2;
      }
    }
  }
  return bufferFrom(output, "binary");
};
var array = postgresArray;
var arrayParser$1 = arrayParser$2;
var parseDate$1 = postgresDate;
var parseInterval = postgresInterval;
var parseByteA = postgresBytea;
function allowNull(fn) {
  return function nullAllowed(value) {
    if (value === null) return value;
    return fn(value);
  };
}
function parseBool$1(value) {
  if (value === null) return value;
  return value === "TRUE" || value === "t" || value === "true" || value === "y" || value === "yes" || value === "on" || value === "1";
}
function parseBoolArray(value) {
  if (!value) return null;
  return array.parse(value, parseBool$1);
}
function parseBaseTenInt(string) {
  return parseInt(string, 10);
}
function parseIntegerArray(value) {
  if (!value) return null;
  return array.parse(value, allowNull(parseBaseTenInt));
}
function parseBigIntegerArray(value) {
  if (!value) return null;
  return array.parse(value, allowNull(function(entry) {
    return parseBigInteger(entry).trim();
  }));
}
var parsePointArray = function(value) {
  if (!value) {
    return null;
  }
  var p = arrayParser$1.create(value, function(entry) {
    if (entry !== null) {
      entry = parsePoint(entry);
    }
    return entry;
  });
  return p.parse();
};
var parseFloatArray = function(value) {
  if (!value) {
    return null;
  }
  var p = arrayParser$1.create(value, function(entry) {
    if (entry !== null) {
      entry = parseFloat(entry);
    }
    return entry;
  });
  return p.parse();
};
var parseStringArray = function(value) {
  if (!value) {
    return null;
  }
  var p = arrayParser$1.create(value);
  return p.parse();
};
var parseDateArray = function(value) {
  if (!value) {
    return null;
  }
  var p = arrayParser$1.create(value, function(entry) {
    if (entry !== null) {
      entry = parseDate$1(entry);
    }
    return entry;
  });
  return p.parse();
};
var parseIntervalArray = function(value) {
  if (!value) {
    return null;
  }
  var p = arrayParser$1.create(value, function(entry) {
    if (entry !== null) {
      entry = parseInterval(entry);
    }
    return entry;
  });
  return p.parse();
};
var parseByteAArray = function(value) {
  if (!value) {
    return null;
  }
  return array.parse(value, allowNull(parseByteA));
};
var parseInteger = function(value) {
  return parseInt(value, 10);
};
var parseBigInteger = function(value) {
  var valStr = String(value);
  if (/^\d+$/.test(valStr)) {
    return valStr;
  }
  return value;
};
var parseJsonArray = function(value) {
  if (!value) {
    return null;
  }
  return array.parse(value, allowNull(JSON.parse));
};
var parsePoint = function(value) {
  if (value[0] !== "(") {
    return null;
  }
  value = value.substring(1, value.length - 1).split(",");
  return {
    x: parseFloat(value[0]),
    y: parseFloat(value[1])
  };
};
var parseCircle = function(value) {
  if (value[0] !== "<" && value[1] !== "(") {
    return null;
  }
  var point = "(";
  var radius = "";
  var pointParsed = false;
  for (var i = 2; i < value.length - 1; i++) {
    if (!pointParsed) {
      point += value[i];
    }
    if (value[i] === ")") {
      pointParsed = true;
      continue;
    } else if (!pointParsed) {
      continue;
    }
    if (value[i] === ",") {
      continue;
    }
    radius += value[i];
  }
  var result2 = parsePoint(point);
  result2.radius = parseFloat(radius);
  return result2;
};
var init$1 = function(register) {
  register(20, parseBigInteger);
  register(21, parseInteger);
  register(23, parseInteger);
  register(26, parseInteger);
  register(700, parseFloat);
  register(701, parseFloat);
  register(16, parseBool$1);
  register(1082, parseDate$1);
  register(1114, parseDate$1);
  register(1184, parseDate$1);
  register(600, parsePoint);
  register(651, parseStringArray);
  register(718, parseCircle);
  register(1e3, parseBoolArray);
  register(1001, parseByteAArray);
  register(1005, parseIntegerArray);
  register(1007, parseIntegerArray);
  register(1028, parseIntegerArray);
  register(1016, parseBigIntegerArray);
  register(1017, parsePointArray);
  register(1021, parseFloatArray);
  register(1022, parseFloatArray);
  register(1231, parseFloatArray);
  register(1014, parseStringArray);
  register(1015, parseStringArray);
  register(1008, parseStringArray);
  register(1009, parseStringArray);
  register(1040, parseStringArray);
  register(1041, parseStringArray);
  register(1115, parseDateArray);
  register(1182, parseDateArray);
  register(1185, parseDateArray);
  register(1186, parseInterval);
  register(1187, parseIntervalArray);
  register(17, parseByteA);
  register(114, JSON.parse.bind(JSON));
  register(3802, JSON.parse.bind(JSON));
  register(199, parseJsonArray);
  register(3807, parseJsonArray);
  register(3907, parseStringArray);
  register(2951, parseStringArray);
  register(791, parseStringArray);
  register(1183, parseStringArray);
  register(1270, parseStringArray);
};
var textParsers$1 = {
  init: init$1
};
var BASE = 1e6;
function readInt8(buffer) {
  var high = buffer.readInt32BE(0);
  var low = buffer.readUInt32BE(4);
  var sign = "";
  if (high < 0) {
    high = ~high + (low === 0);
    low = ~low + 1 >>> 0;
    sign = "-";
  }
  var result2 = "";
  var carry;
  var t;
  var digits;
  var pad;
  var l;
  var i;
  {
    carry = high % BASE;
    high = high / BASE >>> 0;
    t = 4294967296 * carry + low;
    low = t / BASE >>> 0;
    digits = "" + (t - BASE * low);
    if (low === 0 && high === 0) {
      return sign + digits + result2;
    }
    pad = "";
    l = 6 - digits.length;
    for (i = 0; i < l; i++) {
      pad += "0";
    }
    result2 = pad + digits + result2;
  }
  {
    carry = high % BASE;
    high = high / BASE >>> 0;
    t = 4294967296 * carry + low;
    low = t / BASE >>> 0;
    digits = "" + (t - BASE * low);
    if (low === 0 && high === 0) {
      return sign + digits + result2;
    }
    pad = "";
    l = 6 - digits.length;
    for (i = 0; i < l; i++) {
      pad += "0";
    }
    result2 = pad + digits + result2;
  }
  {
    carry = high % BASE;
    high = high / BASE >>> 0;
    t = 4294967296 * carry + low;
    low = t / BASE >>> 0;
    digits = "" + (t - BASE * low);
    if (low === 0 && high === 0) {
      return sign + digits + result2;
    }
    pad = "";
    l = 6 - digits.length;
    for (i = 0; i < l; i++) {
      pad += "0";
    }
    result2 = pad + digits + result2;
  }
  {
    carry = high % BASE;
    t = 4294967296 * carry + low;
    digits = "" + t % BASE;
    return sign + digits + result2;
  }
}
var pgInt8 = readInt8;
var parseInt64 = pgInt8;
var parseBits = function(data, bits, offset, invert, callback) {
  offset = offset || 0;
  invert = invert || false;
  callback = callback || function(lastValue, newValue, bits2) {
    return lastValue * Math.pow(2, bits2) + newValue;
  };
  var offsetBytes = offset >> 3;
  var inv = function(value) {
    if (invert) {
      return ~value & 255;
    }
    return value;
  };
  var mask = 255;
  var firstBits = 8 - offset % 8;
  if (bits < firstBits) {
    mask = 255 << 8 - bits & 255;
    firstBits = bits;
  }
  if (offset) {
    mask = mask >> offset % 8;
  }
  var result2 = 0;
  if (offset % 8 + bits >= 8) {
    result2 = callback(0, inv(data[offsetBytes]) & mask, firstBits);
  }
  var bytes = bits + offset >> 3;
  for (var i = offsetBytes + 1; i < bytes; i++) {
    result2 = callback(result2, inv(data[i]), 8);
  }
  var lastBits = (bits + offset) % 8;
  if (lastBits > 0) {
    result2 = callback(result2, inv(data[bytes]) >> 8 - lastBits, lastBits);
  }
  return result2;
};
var parseFloatFromBits = function(data, precisionBits, exponentBits) {
  var bias = Math.pow(2, exponentBits - 1) - 1;
  var sign = parseBits(data, 1);
  var exponent = parseBits(data, exponentBits, 1);
  if (exponent === 0) {
    return 0;
  }
  var precisionBitsCounter = 1;
  var parsePrecisionBits = function(lastValue, newValue, bits) {
    if (lastValue === 0) {
      lastValue = 1;
    }
    for (var i = 1; i <= bits; i++) {
      precisionBitsCounter /= 2;
      if ((newValue & 1 << bits - i) > 0) {
        lastValue += precisionBitsCounter;
      }
    }
    return lastValue;
  };
  var mantissa = parseBits(data, precisionBits, exponentBits + 1, false, parsePrecisionBits);
  if (exponent == Math.pow(2, exponentBits + 1) - 1) {
    if (mantissa === 0) {
      return sign === 0 ? Infinity : -Infinity;
    }
    return NaN;
  }
  return (sign === 0 ? 1 : -1) * Math.pow(2, exponent - bias) * mantissa;
};
var parseInt16 = function(value) {
  if (parseBits(value, 1) == 1) {
    return -1 * (parseBits(value, 15, 1, true) + 1);
  }
  return parseBits(value, 15, 1);
};
var parseInt32 = function(value) {
  if (parseBits(value, 1) == 1) {
    return -1 * (parseBits(value, 31, 1, true) + 1);
  }
  return parseBits(value, 31, 1);
};
var parseFloat32 = function(value) {
  return parseFloatFromBits(value, 23, 8);
};
var parseFloat64 = function(value) {
  return parseFloatFromBits(value, 52, 11);
};
var parseNumeric = function(value) {
  var sign = parseBits(value, 16, 32);
  if (sign == 49152) {
    return NaN;
  }
  var weight = Math.pow(1e4, parseBits(value, 16, 16));
  var result2 = 0;
  var ndigits = parseBits(value, 16);
  for (var i = 0; i < ndigits; i++) {
    result2 += parseBits(value, 16, 64 + 16 * i) * weight;
    weight /= 1e4;
  }
  var scale = Math.pow(10, parseBits(value, 16, 48));
  return (sign === 0 ? 1 : -1) * Math.round(result2 * scale) / scale;
};
var parseDate2 = function(isUTC, value) {
  var sign = parseBits(value, 1);
  var rawValue = parseBits(value, 63, 1);
  var result2 = new Date((sign === 0 ? 1 : -1) * rawValue / 1e3 + 9466848e5);
  if (!isUTC) {
    result2.setTime(result2.getTime() + result2.getTimezoneOffset() * 6e4);
  }
  result2.usec = rawValue % 1e3;
  result2.getMicroSeconds = function() {
    return this.usec;
  };
  result2.setMicroSeconds = function(value2) {
    this.usec = value2;
  };
  result2.getUTCMicroSeconds = function() {
    return this.usec;
  };
  return result2;
};
var parseArray = function(value) {
  var dim = parseBits(value, 32);
  parseBits(value, 32, 32);
  var elementType = parseBits(value, 32, 64);
  var offset = 96;
  var dims = [];
  for (var i = 0; i < dim; i++) {
    dims[i] = parseBits(value, 32, offset);
    offset += 32;
    offset += 32;
  }
  var parseElement = function(elementType2) {
    var length = parseBits(value, 32, offset);
    offset += 32;
    if (length == 4294967295) {
      return null;
    }
    var result2;
    if (elementType2 == 23 || elementType2 == 20) {
      result2 = parseBits(value, length * 8, offset);
      offset += length * 8;
      return result2;
    } else if (elementType2 == 25) {
      result2 = value.toString(this.encoding, offset >> 3, (offset += length << 3) >> 3);
      return result2;
    } else {
      console.log("ERROR: ElementType not implemented: " + elementType2);
    }
  };
  var parse2 = function(dimension, elementType2) {
    var array2 = [];
    var i2;
    if (dimension.length > 1) {
      var count = dimension.shift();
      for (i2 = 0; i2 < count; i2++) {
        array2[i2] = parse2(dimension, elementType2);
      }
      dimension.unshift(count);
    } else {
      for (i2 = 0; i2 < dimension[0]; i2++) {
        array2[i2] = parseElement(elementType2);
      }
    }
    return array2;
  };
  return parse2(dims, elementType);
};
var parseText = function(value) {
  return value.toString("utf8");
};
var parseBool = function(value) {
  if (value === null) return null;
  return parseBits(value, 8) > 0;
};
var init = function(register) {
  register(20, parseInt64);
  register(21, parseInt16);
  register(23, parseInt32);
  register(26, parseInt32);
  register(1700, parseNumeric);
  register(700, parseFloat32);
  register(701, parseFloat64);
  register(16, parseBool);
  register(1114, parseDate2.bind(null, false));
  register(1184, parseDate2.bind(null, true));
  register(1e3, parseArray);
  register(1007, parseArray);
  register(1016, parseArray);
  register(1008, parseArray);
  register(1009, parseArray);
  register(25, parseText);
};
var binaryParsers$1 = {
  init
};
var builtins = {
  BOOL: 16,
  BYTEA: 17,
  CHAR: 18,
  INT8: 20,
  INT2: 21,
  INT4: 23,
  REGPROC: 24,
  TEXT: 25,
  OID: 26,
  TID: 27,
  XID: 28,
  CID: 29,
  JSON: 114,
  XML: 142,
  PG_NODE_TREE: 194,
  SMGR: 210,
  PATH: 602,
  POLYGON: 604,
  CIDR: 650,
  FLOAT4: 700,
  FLOAT8: 701,
  ABSTIME: 702,
  RELTIME: 703,
  TINTERVAL: 704,
  CIRCLE: 718,
  MACADDR8: 774,
  MONEY: 790,
  MACADDR: 829,
  INET: 869,
  ACLITEM: 1033,
  BPCHAR: 1042,
  VARCHAR: 1043,
  DATE: 1082,
  TIME: 1083,
  TIMESTAMP: 1114,
  TIMESTAMPTZ: 1184,
  INTERVAL: 1186,
  TIMETZ: 1266,
  BIT: 1560,
  VARBIT: 1562,
  NUMERIC: 1700,
  REFCURSOR: 1790,
  REGPROCEDURE: 2202,
  REGOPER: 2203,
  REGOPERATOR: 2204,
  REGCLASS: 2205,
  REGTYPE: 2206,
  UUID: 2950,
  TXID_SNAPSHOT: 2970,
  PG_LSN: 3220,
  PG_NDISTINCT: 3361,
  PG_DEPENDENCIES: 3402,
  TSVECTOR: 3614,
  TSQUERY: 3615,
  GTSVECTOR: 3642,
  REGCONFIG: 3734,
  REGDICTIONARY: 3769,
  JSONB: 3802,
  REGNAMESPACE: 4089,
  REGROLE: 4096
};
var textParsers = textParsers$1;
var binaryParsers = binaryParsers$1;
var arrayParser = arrayParser$2;
var builtinTypes = builtins;
pgTypes.getTypeParser = getTypeParser;
pgTypes.setTypeParser = setTypeParser;
pgTypes.arrayParser = arrayParser;
pgTypes.builtins = builtinTypes;
var typeParsers = {
  text: {},
  binary: {}
};
function noParse(val2) {
  return String(val2);
}
function getTypeParser(oid, format) {
  format = format || "text";
  if (!typeParsers[format]) {
    return noParse;
  }
  return typeParsers[format][oid] || noParse;
}
function setTypeParser(oid, format, parseFn) {
  if (typeof format == "function") {
    parseFn = format;
    format = "text";
  }
  typeParsers[format][oid] = parseFn;
}
textParsers.init(function(oid, converter) {
  typeParsers.text[oid] = converter;
});
binaryParsers.init(function(oid, converter) {
  typeParsers.binary[oid] = converter;
});
(function(module) {
  let user;
  try {
    user = process.platform === "win32" ? process.env.USERNAME : process.env.USER;
  } catch {
  }
  module.exports = {
    // database host. defaults to localhost
    host: "localhost",
    // database user's name
    user,
    // name of database to connect
    database: void 0,
    // database user's password
    password: null,
    // a Postgres connection string to be used instead of setting individual connection items
    // NOTE:  Setting this value will cause it to override any other value (such as database or user) defined
    // in the defaults object.
    connectionString: void 0,
    // database port
    port: 5432,
    // number of rows to return at a time from a prepared statement's
    // portal. 0 will return all rows at once
    rows: 0,
    // binary result mode
    binary: false,
    // Connection pool options - see https://github.com/brianc/node-pg-pool
    // number of connections to use in connection pool
    // 0 will disable connection pooling
    max: 10,
    // max milliseconds a client can go unused before it is removed
    // from the pool and destroyed
    idleTimeoutMillis: 3e4,
    client_encoding: "",
    ssl: false,
    // SSL negotiation style: 'postgres' (traditional SSLRequest) or 'direct'
    sslnegotiation: void 0,
    application_name: void 0,
    fallback_application_name: void 0,
    options: void 0,
    parseInputDatesAsUTC: false,
    // max milliseconds any query using this connection will execute for before timing out in error.
    // false=unlimited
    statement_timeout: false,
    // Abort any statement that waits longer than the specified duration in milliseconds while attempting to acquire a lock.
    // false=unlimited
    lock_timeout: false,
    // Terminate any session with an open transaction that has been idle for longer than the specified duration in milliseconds
    // false=unlimited
    idle_in_transaction_session_timeout: false,
    // max milliseconds to wait for query to complete (client side)
    query_timeout: false,
    connect_timeout: 0,
    keepalives: 1,
    keepalives_idle: 0
  };
  const pgTypes$1 = pgTypes;
  const parseBigInteger2 = pgTypes$1.getTypeParser(20, "text");
  const parseBigIntegerArray2 = pgTypes$1.getTypeParser(1016, "text");
  module.exports.__defineSetter__("parseInt8", function(val2) {
    pgTypes$1.setTypeParser(20, "text", val2 ? pgTypes$1.getTypeParser(23, "text") : parseBigInteger2);
    pgTypes$1.setTypeParser(1016, "text", val2 ? pgTypes$1.getTypeParser(1007, "text") : parseBigIntegerArray2);
  });
})(defaults$3);
var defaultsExports = defaults$3.exports;
const defaults$2 = defaultsExports;
const { isDate } = require$$1;
function escapeElement(elementRepresentation) {
  const escaped = elementRepresentation.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return '"' + escaped + '"';
}
function arrayString(val2) {
  let result2 = "{";
  for (let i = 0; i < val2.length; i++) {
    if (i > 0) {
      result2 += ",";
    }
    let item = val2[i];
    if (item == null) {
      result2 += "NULL";
    } else if (Array.isArray(item)) {
      result2 += arrayString(item);
    } else if (ArrayBuffer.isView(item)) {
      if (!(item instanceof Buffer)) {
        item = Buffer.from(item.buffer, item.byteOffset, item.byteLength);
      }
      result2 += "\\\\x" + item.toString("hex");
    } else {
      result2 += escapeElement(prepareValue(item));
    }
  }
  result2 += "}";
  return result2;
}
const prepareValue = function(val2, seen) {
  if (val2 == null) {
    return null;
  }
  if (typeof val2 === "object") {
    if (val2 instanceof Buffer) {
      return val2;
    }
    if (ArrayBuffer.isView(val2)) {
      return Buffer.from(val2.buffer, val2.byteOffset, val2.byteLength);
    }
    if (isDate(val2)) {
      if (defaults$2.parseInputDatesAsUTC) {
        return dateToStringUTC(val2);
      } else {
        return dateToString(val2);
      }
    }
    if (Array.isArray(val2)) {
      return arrayString(val2);
    }
    return prepareObject(val2, seen);
  }
  return val2.toString();
};
function prepareObject(val2, seen) {
  if (val2 && typeof val2.toPostgres === "function") {
    seen = seen || [];
    if (seen.indexOf(val2) !== -1) {
      throw new Error('circular reference detected while preparing "' + val2 + '" for query');
    }
    seen.push(val2);
    return prepareValue(val2.toPostgres(prepareValue), seen);
  }
  return JSON.stringify(val2);
}
function dateToString(date) {
  let offset = -date.getTimezoneOffset();
  let year = date.getFullYear();
  const isBCYear = year < 1;
  if (isBCYear) year = Math.abs(year) + 1;
  let ret = String(year).padStart(4, "0") + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0") + "T" + String(date.getHours()).padStart(2, "0") + ":" + String(date.getMinutes()).padStart(2, "0") + ":" + String(date.getSeconds()).padStart(2, "0") + "." + String(date.getMilliseconds()).padStart(3, "0");
  if (offset < 0) {
    ret += "-";
    offset *= -1;
  } else {
    ret += "+";
  }
  ret += String(Math.floor(offset / 60)).padStart(2, "0") + ":" + String(offset % 60).padStart(2, "0");
  if (isBCYear) ret += " BC";
  return ret;
}
function dateToStringUTC(date) {
  let year = date.getUTCFullYear();
  const isBCYear = year < 1;
  if (isBCYear) year = Math.abs(year) + 1;
  let ret = String(year).padStart(4, "0") + "-" + String(date.getUTCMonth() + 1).padStart(2, "0") + "-" + String(date.getUTCDate()).padStart(2, "0") + "T" + String(date.getUTCHours()).padStart(2, "0") + ":" + String(date.getUTCMinutes()).padStart(2, "0") + ":" + String(date.getUTCSeconds()).padStart(2, "0") + "." + String(date.getUTCMilliseconds()).padStart(3, "0");
  ret += "+00:00";
  if (isBCYear) ret += " BC";
  return ret;
}
function normalizeQueryConfig(config, values, callback) {
  config = typeof config === "string" ? { text: config } : config;
  if (values) {
    if (typeof values === "function") {
      config.callback = values;
    } else {
      config.values = values;
    }
  }
  if (callback) {
    config.callback = callback;
  }
  return config;
}
const escapeIdentifier = function(str) {
  return '"' + str.replace(/"/g, '""') + '"';
};
const escapeLiteral = function(str) {
  let hasBackslash = false;
  let escaped = "'";
  if (str == null) {
    return "''";
  }
  if (typeof str !== "string") {
    return "''";
  }
  for (let i = 0; i < str.length; i++) {
    const c = str[i];
    if (c === "'") {
      escaped += c + c;
    } else if (c === "\\") {
      escaped += c + c;
      hasBackslash = true;
    } else {
      escaped += c;
    }
  }
  escaped += "'";
  if (hasBackslash === true) {
    escaped = " E" + escaped;
  }
  return escaped;
};
var utils$3 = {
  prepareValue: function prepareValueWrapper(value) {
    return prepareValue(value);
  },
  normalizeQueryConfig,
  escapeIdentifier,
  escapeLiteral
};
const nodeCrypto = require$$0;
var utils$2 = {
  postgresMd5PasswordHash,
  randomBytes,
  deriveKey,
  sha256,
  hashByName,
  hmacSha256,
  md5
};
const webCrypto = nodeCrypto.webcrypto || globalThis.crypto;
const subtleCrypto = webCrypto.subtle;
const textEncoder = new TextEncoder();
function randomBytes(length) {
  return webCrypto.getRandomValues(Buffer.alloc(length));
}
async function md5(string) {
  try {
    return nodeCrypto.createHash("md5").update(string, "utf-8").digest("hex");
  } catch (e) {
    const data = typeof string === "string" ? textEncoder.encode(string) : string;
    const hash = await subtleCrypto.digest("MD5", data);
    return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
}
async function postgresMd5PasswordHash(user, password2, salt) {
  const inner = await md5(password2 + user);
  const outer = await md5(Buffer.concat([Buffer.from(inner), salt]));
  return "md5" + outer;
}
async function sha256(text) {
  return await subtleCrypto.digest("SHA-256", text);
}
async function hashByName(hashName, text) {
  return await subtleCrypto.digest(hashName, text);
}
async function hmacSha256(keyBuffer, msg) {
  const key = await subtleCrypto.importKey("raw", keyBuffer, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return await subtleCrypto.sign("HMAC", key, textEncoder.encode(msg));
}
async function deriveKey(password2, salt, iterations) {
  const key = await subtleCrypto.importKey("raw", textEncoder.encode(password2), "PBKDF2", false, ["deriveBits"]);
  const params = { name: "PBKDF2", hash: "SHA-256", salt, iterations };
  return await subtleCrypto.deriveBits(params, key, 32 * 8, ["deriveBits"]);
}
function x509Error(msg, cert) {
  return new Error("SASL channel binding: " + msg + " when parsing public certificate " + cert.toString("base64"));
}
function readASN1Length(data, index) {
  let length = data[index++];
  if (length < 128) return { length, index };
  const lengthBytes = length & 127;
  if (lengthBytes > 4) throw x509Error("bad length", data);
  length = 0;
  for (let i = 0; i < lengthBytes; i++) {
    length = length << 8 | data[index++];
  }
  return { length, index };
}
function readASN1OID(data, index) {
  if (data[index++] !== 6) throw x509Error("non-OID data", data);
  const { length: OIDLength, index: indexAfterOIDLength } = readASN1Length(data, index);
  index = indexAfterOIDLength;
  const lastIndex = index + OIDLength;
  const byte1 = data[index++];
  let oid = (byte1 / 40 >> 0) + "." + byte1 % 40;
  while (index < lastIndex) {
    let value = 0;
    while (index < lastIndex) {
      const nextByte = data[index++];
      value = value << 7 | nextByte & 127;
      if (nextByte < 128) break;
    }
    oid += "." + value;
  }
  return { oid, index };
}
function expectASN1Seq(data, index) {
  if (data[index++] !== 48) throw x509Error("non-sequence data", data);
  return readASN1Length(data, index);
}
function signatureAlgorithmHashFromCertificate$1(data, index) {
  if (index === void 0) index = 0;
  index = expectASN1Seq(data, index).index;
  const { length: certInfoLength, index: indexAfterCertInfoLength } = expectASN1Seq(data, index);
  index = indexAfterCertInfoLength + certInfoLength;
  index = expectASN1Seq(data, index).index;
  const { oid, index: indexAfterOID } = readASN1OID(data, index);
  switch (oid) {
    case "1.2.840.113549.1.1.4":
      return "MD5";
    case "1.2.840.113549.1.1.5":
      return "SHA-1";
    case "1.2.840.113549.1.1.11":
      return "SHA-256";
    case "1.2.840.113549.1.1.12":
      return "SHA-384";
    case "1.2.840.113549.1.1.13":
      return "SHA-512";
    case "1.2.840.113549.1.1.14":
      return "SHA-224";
    case "1.2.840.113549.1.1.15":
      return "SHA512-224";
    case "1.2.840.113549.1.1.16":
      return "SHA512-256";
    case "1.2.840.10045.4.1":
      return "SHA-1";
    case "1.2.840.10045.4.3.1":
      return "SHA-224";
    case "1.2.840.10045.4.3.2":
      return "SHA-256";
    case "1.2.840.10045.4.3.3":
      return "SHA-384";
    case "1.2.840.10045.4.3.4":
      return "SHA-512";
    case "1.2.840.113549.1.1.10": {
      index = indexAfterOID;
      index = expectASN1Seq(data, index).index;
      if (data[index++] !== 160) throw x509Error("non-tag data", data);
      index = readASN1Length(data, index).index;
      index = expectASN1Seq(data, index).index;
      const { oid: hashOID } = readASN1OID(data, index);
      switch (hashOID) {
        case "1.2.840.113549.2.5":
          return "MD5";
        case "1.3.14.3.2.26":
          return "SHA-1";
        case "2.16.840.1.101.3.4.2.1":
          return "SHA-256";
        case "2.16.840.1.101.3.4.2.2":
          return "SHA-384";
        case "2.16.840.1.101.3.4.2.3":
          return "SHA-512";
      }
      throw x509Error("unknown hash OID " + hashOID, data);
    }
    case "1.3.101.110":
    case "1.3.101.112":
      return "SHA-512";
    case "1.3.101.111":
    case "1.3.101.113":
      throw x509Error("Ed448 certificate channel binding is not currently supported by Postgres");
  }
  throw x509Error("unknown OID " + oid, data);
}
var certSignatures = { signatureAlgorithmHashFromCertificate: signatureAlgorithmHashFromCertificate$1 };
const crypto$1 = utils$2;
const { signatureAlgorithmHashFromCertificate } = certSignatures;
function saslprep(password2) {
  const nonAsciiSpace = /[\u00A0\u1680\u2000-\u200B\u202F\u205F\u3000]/g;
  const mappedToNothing = /[\u00AD\u034F\u1806\u180B\u180C\u180D\u200C\u200D\u2060\uFE00-\uFE0F\uFEFF]/g;
  return password2.replace(nonAsciiSpace, " ").replace(mappedToNothing, "").normalize("NFKC");
}
const DEFAULT_MAX_SCRAM_ITERATIONS = 1e5;
function startSession(mechanisms, stream2, scramMaxIterations = DEFAULT_MAX_SCRAM_ITERATIONS) {
  const candidates = ["SCRAM-SHA-256"];
  if (stream2) candidates.unshift("SCRAM-SHA-256-PLUS");
  const mechanism = candidates.find((candidate) => mechanisms.includes(candidate));
  if (!mechanism) {
    throw new Error("SASL: Only mechanism(s) " + candidates.join(" and ") + " are supported");
  }
  if (mechanism === "SCRAM-SHA-256-PLUS" && typeof stream2.getPeerCertificate !== "function") {
    throw new Error("SASL: Mechanism SCRAM-SHA-256-PLUS requires a certificate");
  }
  const clientNonce = crypto$1.randomBytes(18).toString("base64");
  const gs2Header = mechanism === "SCRAM-SHA-256-PLUS" ? "p=tls-server-end-point" : stream2 ? "y" : "n";
  return {
    mechanism,
    clientNonce,
    response: gs2Header + ",,n=*,r=" + clientNonce,
    message: "SASLInitialResponse",
    scramMaxIterations
  };
}
async function continueSession(session, password2, serverData, stream2) {
  if (session.message !== "SASLInitialResponse") {
    throw new Error("SASL: Last message was not SASLInitialResponse");
  }
  if (typeof password2 !== "string") {
    throw new Error("SASL: SCRAM-SERVER-FIRST-MESSAGE: client password must be a string");
  }
  if (password2 === "") {
    throw new Error("SASL: SCRAM-SERVER-FIRST-MESSAGE: client password must be a non-empty string");
  }
  if (typeof serverData !== "string") {
    throw new Error("SASL: SCRAM-SERVER-FIRST-MESSAGE: serverData must be a string");
  }
  const sv = parseServerFirstMessage(serverData);
  if (!sv.nonce.startsWith(session.clientNonce)) {
    throw new Error("SASL: SCRAM-SERVER-FIRST-MESSAGE: server nonce does not start with client nonce");
  } else if (sv.nonce.length === session.clientNonce.length) {
    throw new Error("SASL: SCRAM-SERVER-FIRST-MESSAGE: server nonce is too short");
  }
  const scramMaxIterations = typeof session.scramMaxIterations === "number" ? session.scramMaxIterations : DEFAULT_MAX_SCRAM_ITERATIONS;
  if (scramMaxIterations !== 0 && sv.iteration > scramMaxIterations) {
    throw new Error(
      "SASL: SCRAM-SERVER-FIRST-MESSAGE: iteration count " + sv.iteration + " exceeds scramMaxIterations of " + scramMaxIterations
    );
  }
  const clientFirstMessageBare = "n=*,r=" + session.clientNonce;
  const serverFirstMessage = "r=" + sv.nonce + ",s=" + sv.salt + ",i=" + sv.iteration;
  let channelBinding = stream2 ? "eSws" : "biws";
  if (session.mechanism === "SCRAM-SHA-256-PLUS") {
    const peerCert = stream2.getPeerCertificate().raw;
    let hashName = signatureAlgorithmHashFromCertificate(peerCert);
    if (hashName === "MD5" || hashName === "SHA-1") hashName = "SHA-256";
    const certHash = await crypto$1.hashByName(hashName, peerCert);
    const bindingData = Buffer.concat([Buffer.from("p=tls-server-end-point,,"), Buffer.from(certHash)]);
    channelBinding = bindingData.toString("base64");
  }
  const clientFinalMessageWithoutProof = "c=" + channelBinding + ",r=" + sv.nonce;
  const authMessage = clientFirstMessageBare + "," + serverFirstMessage + "," + clientFinalMessageWithoutProof;
  const saltBytes = Buffer.from(sv.salt, "base64");
  const saltedPassword = await crypto$1.deriveKey(saslprep(password2), saltBytes, sv.iteration);
  const clientKey = await crypto$1.hmacSha256(saltedPassword, "Client Key");
  const storedKey = await crypto$1.sha256(clientKey);
  const clientSignature = await crypto$1.hmacSha256(storedKey, authMessage);
  const clientProof = xorBuffers(Buffer.from(clientKey), Buffer.from(clientSignature)).toString("base64");
  const serverKey = await crypto$1.hmacSha256(saltedPassword, "Server Key");
  const serverSignatureBytes = await crypto$1.hmacSha256(serverKey, authMessage);
  session.message = "SASLResponse";
  session.serverSignature = Buffer.from(serverSignatureBytes).toString("base64");
  session.response = clientFinalMessageWithoutProof + ",p=" + clientProof;
}
function finalizeSession(session, serverData) {
  if (session.message !== "SASLResponse") {
    throw new Error("SASL: Last message was not SASLResponse");
  }
  if (typeof serverData !== "string") {
    throw new Error("SASL: SCRAM-SERVER-FINAL-MESSAGE: serverData must be a string");
  }
  const { serverSignature } = parseServerFinalMessage(serverData);
  if (serverSignature !== session.serverSignature) {
    throw new Error("SASL: SCRAM-SERVER-FINAL-MESSAGE: server signature does not match");
  }
}
function isPrintableChars(text) {
  if (typeof text !== "string") {
    throw new TypeError("SASL: text must be a string");
  }
  return text.split("").map((_, i) => text.charCodeAt(i)).every((c) => c >= 33 && c <= 43 || c >= 45 && c <= 126);
}
function isBase64(text) {
  return /^(?:[a-zA-Z0-9+/]{4})*(?:[a-zA-Z0-9+/]{2}==|[a-zA-Z0-9+/]{3}=)?$/.test(text);
}
function parseAttributePairs(text) {
  if (typeof text !== "string") {
    throw new TypeError("SASL: attribute pairs text must be a string");
  }
  return new Map(
    text.split(",").map((attrValue) => {
      if (!/^.=/.test(attrValue)) {
        throw new Error("SASL: Invalid attribute pair entry");
      }
      const name = attrValue[0];
      const value = attrValue.substring(2);
      return [name, value];
    })
  );
}
function parseServerFirstMessage(data) {
  const attrPairs = parseAttributePairs(data);
  const nonce = attrPairs.get("r");
  if (!nonce) {
    throw new Error("SASL: SCRAM-SERVER-FIRST-MESSAGE: nonce missing");
  } else if (!isPrintableChars(nonce)) {
    throw new Error("SASL: SCRAM-SERVER-FIRST-MESSAGE: nonce must only contain printable characters");
  }
  const salt = attrPairs.get("s");
  if (!salt) {
    throw new Error("SASL: SCRAM-SERVER-FIRST-MESSAGE: salt missing");
  } else if (!isBase64(salt)) {
    throw new Error("SASL: SCRAM-SERVER-FIRST-MESSAGE: salt must be base64");
  }
  const iterationText = attrPairs.get("i");
  if (!iterationText) {
    throw new Error("SASL: SCRAM-SERVER-FIRST-MESSAGE: iteration missing");
  } else if (!/^[1-9][0-9]*$/.test(iterationText)) {
    throw new Error("SASL: SCRAM-SERVER-FIRST-MESSAGE: invalid iteration count");
  }
  const iteration = parseInt(iterationText, 10);
  return {
    nonce,
    salt,
    iteration
  };
}
function parseServerFinalMessage(serverData) {
  const attrPairs = parseAttributePairs(serverData);
  const error = attrPairs.get("e");
  const serverSignature = attrPairs.get("v");
  if (error) {
    throw new Error(`SASL: SCRAM-SERVER-FINAL-MESSAGE: server returned error: "${error}"`);
  }
  if (!serverSignature) {
    throw new Error("SASL: SCRAM-SERVER-FINAL-MESSAGE: server signature is missing");
  } else if (!isBase64(serverSignature)) {
    throw new Error("SASL: SCRAM-SERVER-FINAL-MESSAGE: server signature must be base64");
  }
  return {
    serverSignature
  };
}
function xorBuffers(a, b) {
  if (!Buffer.isBuffer(a)) {
    throw new TypeError("first argument must be a Buffer");
  }
  if (!Buffer.isBuffer(b)) {
    throw new TypeError("second argument must be a Buffer");
  }
  if (a.length !== b.length) {
    throw new Error("Buffer lengths must match");
  }
  if (a.length === 0) {
    throw new Error("Buffers cannot be empty");
  }
  return Buffer.from(a.map((_, i) => a[i] ^ b[i]));
}
var sasl$1 = {
  startSession,
  continueSession,
  finalizeSession,
  DEFAULT_MAX_SCRAM_ITERATIONS
};
const types$1 = pgTypes;
function TypeOverrides$1(userTypes) {
  this._types = userTypes || types$1;
  this.text = {};
  this.binary = {};
}
TypeOverrides$1.prototype.getOverrides = function(format) {
  switch (format) {
    case "text":
      return this.text;
    case "binary":
      return this.binary;
    default:
      return {};
  }
};
TypeOverrides$1.prototype.setTypeParser = function(oid, format, parseFn) {
  if (typeof format === "function") {
    parseFn = format;
    format = "text";
  }
  this.getOverrides(format)[oid] = parseFn;
};
TypeOverrides$1.prototype.getTypeParser = function(oid, format) {
  format = format || "text";
  return this.getOverrides(format)[oid] || this._types.getTypeParser(oid, format);
};
var typeOverrides = TypeOverrides$1;
function parse$3(str, options = {}) {
  if (str.charAt(0) === "/") {
    const config2 = str.split(" ");
    return { host: config2[0], database: config2[1] };
  }
  const config = /* @__PURE__ */ Object.create(null);
  let result2;
  let dummyHost = false;
  if (/ |%[^a-f0-9]|%[a-f0-9][^a-f0-9]/i.test(str)) {
    str = encodeURI(str).replace(/%25(\d\d)/g, "%$1");
  }
  try {
    try {
      result2 = new URL(str, "postgres://base");
    } catch (e) {
      result2 = new URL(str.replace("@/", "@___DUMMY___/"), "postgres://base");
      dummyHost = true;
    }
  } catch (err) {
    err.input && (err.input = "*****REDACTED*****");
    throw err;
  }
  for (const entry of result2.searchParams.entries()) {
    config[entry[0]] = entry[1];
  }
  config.user = config.user || decodeURIComponent(result2.username);
  config.password = config.password || decodeURIComponent(result2.password);
  if (result2.protocol == "socket:") {
    config.host = decodeURI(result2.pathname);
    config.database = result2.searchParams.get("db");
    config.client_encoding = result2.searchParams.get("encoding");
    return config;
  }
  const hostname = dummyHost ? "" : result2.hostname;
  if (!config.host) {
    config.host = decodeURIComponent(hostname);
  } else if (hostname && /^%2f/i.test(hostname)) {
    result2.pathname = hostname + result2.pathname;
  }
  if (!config.port) {
    config.port = result2.port;
  }
  const pathname = result2.pathname.slice(1) || null;
  config.database = pathname ? decodeURI(pathname) : null;
  if (config.ssl === "true" || config.ssl === "1") {
    config.ssl = true;
  }
  if (config.ssl === "0") {
    config.ssl = false;
  }
  if (config.sslcert || config.sslkey || config.sslrootcert || config.sslmode) {
    config.ssl = {};
  }
  if (config.sslnegotiation === "direct" && config.ssl === void 0) {
    config.ssl = true;
  }
  const fs = config.sslcert || config.sslkey || config.sslrootcert ? require$$0$1 : null;
  if (config.sslcert) {
    config.ssl.cert = fs.readFileSync(config.sslcert).toString();
  }
  if (config.sslkey) {
    config.ssl.key = fs.readFileSync(config.sslkey).toString();
  }
  if (config.sslrootcert) {
    config.ssl.ca = fs.readFileSync(config.sslrootcert).toString();
  }
  if (options.useLibpqCompat && config.uselibpqcompat) {
    throw new Error("Both useLibpqCompat and uselibpqcompat are set. Please use only one of them.");
  }
  if (config.uselibpqcompat === "true" || options.useLibpqCompat) {
    switch (config.sslmode) {
      case "disable": {
        config.ssl = false;
        break;
      }
      case "prefer": {
        config.ssl.rejectUnauthorized = false;
        break;
      }
      case "require": {
        if (config.sslrootcert) {
          config.ssl.checkServerIdentity = function() {
          };
        } else {
          config.ssl.rejectUnauthorized = false;
        }
        break;
      }
      case "verify-ca": {
        if (!config.ssl.ca) {
          throw new Error(
            "SECURITY WARNING: Using sslmode=verify-ca requires specifying a CA with sslrootcert. If a public CA is used, verify-ca allows connections to a server that somebody else may have registered with the CA, making you vulnerable to Man-in-the-Middle attacks. Either specify a custom CA certificate with sslrootcert parameter or use sslmode=verify-full for proper security."
          );
        }
        config.ssl.checkServerIdentity = function() {
        };
        break;
      }
    }
  } else {
    switch (config.sslmode) {
      case "disable": {
        config.ssl = false;
        break;
      }
      case "prefer":
      case "require":
      case "verify-ca":
      case "verify-full": {
        if (config.sslmode !== "verify-full") {
          deprecatedSslModeWarning(config.sslmode);
        }
        break;
      }
      case "no-verify": {
        config.ssl.rejectUnauthorized = false;
        break;
      }
    }
  }
  return config;
}
function toConnectionOptions(sslConfig) {
  const connectionOptions = Object.entries(sslConfig).reduce((c, [key, value]) => {
    if (value !== void 0 && value !== null) {
      c[key] = value;
    }
    return c;
  }, /* @__PURE__ */ Object.create(null));
  return connectionOptions;
}
function toClientConfig(config) {
  const poolConfig = Object.entries(config).reduce((c, [key, value]) => {
    if (key === "ssl") {
      const sslConfig = value;
      if (typeof sslConfig === "boolean") {
        c[key] = sslConfig;
      }
      if (typeof sslConfig === "object") {
        c[key] = toConnectionOptions(sslConfig);
      }
    } else if (value !== void 0 && value !== null) {
      if (key === "port") {
        if (value !== "") {
          const v = parseInt(value, 10);
          if (isNaN(v)) {
            throw new Error(`Invalid ${key}: ${value}`);
          }
          c[key] = v;
        }
      } else {
        c[key] = value;
      }
    }
    return c;
  }, /* @__PURE__ */ Object.create(null));
  return poolConfig;
}
function parseIntoClientConfig(str) {
  return toClientConfig(parse$3(str));
}
function deprecatedSslModeWarning(sslmode) {
  if (!deprecatedSslModeWarning.warned && typeof process !== "undefined" && process.emitWarning) {
    deprecatedSslModeWarning.warned = true;
    process.emitWarning(`SECURITY WARNING: The SSL modes 'prefer', 'require', and 'verify-ca' are treated as aliases for 'verify-full'.
In the next major version (pg-connection-string v3.0.0 and pg v9.0.0), these modes will adopt standard libpq semantics, which have weaker security guarantees.

To prepare for this change:
- If you want the current behavior, explicitly use 'sslmode=verify-full'
- If you want libpq compatibility now, use 'uselibpqcompat=true&sslmode=${sslmode}'

See https://www.postgresql.org/docs/current/libpq-ssl.html for libpq SSL mode definitions.`);
  }
}
var pgConnectionString = parse$3;
parse$3.parse = parse$3;
parse$3.toClientConfig = toClientConfig;
parse$3.parseIntoClientConfig = parseIntoClientConfig;
const dns = require$$0$2;
const defaults$1 = defaultsExports;
const parse$2 = pgConnectionString.parse;
const val = function(key, config, envVar) {
  if (config[key]) {
    return config[key];
  }
  if (envVar === void 0) {
    envVar = process.env["PG" + key.toUpperCase()];
  } else if (envVar === false) ;
  else {
    envVar = process.env[envVar];
  }
  return envVar || defaults$1[key];
};
const readSSLConfigFromEnvironment = function() {
  switch (process.env.PGSSLMODE) {
    case "disable":
      return false;
    case "prefer":
    case "require":
    case "verify-ca":
    case "verify-full":
      return true;
    case "no-verify":
      return { rejectUnauthorized: false };
  }
  return defaults$1.ssl;
};
const quoteParamValue = function(value) {
  return "'" + ("" + value).replace(/\\/g, "\\\\").replace(/'/g, "\\'") + "'";
};
const add = function(params, config, paramName) {
  const value = config[paramName];
  if (value !== void 0 && value !== null) {
    params.push(paramName + "=" + quoteParamValue(value));
  }
};
let ConnectionParameters$1 = class ConnectionParameters {
  constructor(config) {
    config = typeof config === "string" ? parse$2(config) : config || {};
    if (config.connectionString) {
      config = Object.assign({}, config, parse$2(config.connectionString));
    }
    this.user = val("user", config);
    this.database = val("database", config);
    if (this.database === void 0) {
      this.database = this.user;
    }
    this.port = parseInt(val("port", config), 10);
    this.host = val("host", config);
    Object.defineProperty(this, "password", {
      configurable: true,
      enumerable: false,
      writable: true,
      value: val("password", config)
    });
    this.binary = val("binary", config);
    this.options = val("options", config);
    this.ssl = typeof config.ssl === "undefined" ? readSSLConfigFromEnvironment() : config.ssl;
    if (typeof this.ssl === "string") {
      if (this.ssl === "true") {
        this.ssl = true;
      }
    }
    if (this.ssl === "no-verify") {
      this.ssl = { rejectUnauthorized: false };
    }
    if (this.ssl && this.ssl.key) {
      Object.defineProperty(this.ssl, "key", {
        enumerable: false
      });
    }
    this.sslnegotiation = val("sslnegotiation", config, "PGSSLNEGOTIATION");
    if (this.sslnegotiation !== void 0 && this.sslnegotiation !== "postgres" && this.sslnegotiation !== "direct") {
      throw new Error(
        `Invalid sslnegotiation value: "${this.sslnegotiation}". Valid values are "postgres" and "direct".`
      );
    }
    if (this.sslnegotiation === "direct" && !this.ssl) {
      throw new Error("sslnegotiation=direct requires SSL to be enabled");
    }
    this.client_encoding = val("client_encoding", config);
    this.replication = val("replication", config);
    this.isDomainSocket = !(this.host || "").indexOf("/");
    this.application_name = val("application_name", config, "PGAPPNAME");
    this.fallback_application_name = val("fallback_application_name", config, false);
    this.statement_timeout = val("statement_timeout", config, false);
    this.lock_timeout = val("lock_timeout", config, false);
    this.idle_in_transaction_session_timeout = val("idle_in_transaction_session_timeout", config, false);
    this.query_timeout = val("query_timeout", config, false);
    if (config.connectionTimeoutMillis === void 0) {
      this.connect_timeout = process.env.PGCONNECT_TIMEOUT || 0;
    } else {
      this.connect_timeout = Math.floor(config.connectionTimeoutMillis / 1e3);
    }
    if (config.keepAlive === false) {
      this.keepalives = 0;
    } else if (config.keepAlive === true) {
      this.keepalives = 1;
    }
    if (typeof config.keepAliveInitialDelayMillis === "number") {
      this.keepalives_idle = Math.floor(config.keepAliveInitialDelayMillis / 1e3);
    }
  }
  getLibpqConnectionString(cb) {
    const params = [];
    add(params, this, "user");
    add(params, this, "password");
    add(params, this, "port");
    add(params, this, "application_name");
    add(params, this, "fallback_application_name");
    add(params, this, "connect_timeout");
    add(params, this, "options");
    const ssl = typeof this.ssl === "object" ? this.ssl : this.ssl ? { sslmode: this.ssl } : {};
    add(params, ssl, "sslmode");
    add(params, ssl, "sslca");
    add(params, ssl, "sslkey");
    add(params, ssl, "sslcert");
    add(params, ssl, "sslrootcert");
    add(params, this, "sslnegotiation");
    if (this.database) {
      params.push("dbname=" + quoteParamValue(this.database));
    }
    if (this.replication) {
      params.push("replication=" + quoteParamValue(this.replication));
    }
    if (this.host) {
      params.push("host=" + quoteParamValue(this.host));
    }
    if (this.isDomainSocket) {
      return cb(null, params.join(" "));
    }
    if (this.client_encoding) {
      params.push("client_encoding=" + quoteParamValue(this.client_encoding));
    }
    dns.lookup(this.host, function(err, address) {
      if (err) return cb(err, null);
      params.push("hostaddr=" + quoteParamValue(address));
      return cb(null, params.join(" "));
    });
  }
};
var connectionParameters = ConnectionParameters$1;
const types = pgTypes;
const matchRegexp = /^([A-Za-z]+)(?: (\d+))?(?: (\d+))?/;
let Result$1 = class Result {
  constructor(rowMode, types2) {
    this.command = null;
    this.rowCount = null;
    this.oid = null;
    this.rows = [];
    this.fields = [];
    this._parsers = void 0;
    this._types = types2;
    this.RowCtor = null;
    this.rowAsArray = rowMode === "array";
    if (this.rowAsArray) {
      this.parseRow = this._parseRowAsArray;
    }
    this._prebuiltEmptyResultObject = null;
  }
  // adds a command complete message
  addCommandComplete(msg) {
    let match;
    if (msg.text) {
      match = matchRegexp.exec(msg.text);
    } else {
      match = matchRegexp.exec(msg.command);
    }
    if (match) {
      this.command = match[1];
      if (match[3]) {
        this.oid = parseInt(match[2], 10);
        this.rowCount = parseInt(match[3], 10);
      } else if (match[2]) {
        this.rowCount = parseInt(match[2], 10);
      }
    }
  }
  _parseRowAsArray(rowData) {
    const row = new Array(rowData.length);
    for (let i = 0, len = rowData.length; i < len; i++) {
      const rawValue = rowData[i];
      if (rawValue !== null) {
        row[i] = this._parsers[i](rawValue);
      } else {
        row[i] = null;
      }
    }
    return row;
  }
  parseRow(rowData) {
    const row = { ...this._prebuiltEmptyResultObject };
    for (let i = 0, len = rowData.length; i < len; i++) {
      const rawValue = rowData[i];
      const field = this.fields[i].name;
      if (rawValue !== null) {
        const v = this.fields[i].format === "binary" ? Buffer.from(rawValue) : rawValue;
        row[field] = this._parsers[i](v);
      } else {
        row[field] = null;
      }
    }
    return row;
  }
  addRow(row) {
    this.rows.push(row);
  }
  addFields(fieldDescriptions) {
    this.fields = fieldDescriptions;
    if (this.fields.length) {
      this._parsers = new Array(fieldDescriptions.length);
    }
    const row = /* @__PURE__ */ Object.create(null);
    for (let i = 0; i < fieldDescriptions.length; i++) {
      const desc = fieldDescriptions[i];
      row[desc.name] = null;
      if (this._types) {
        this._parsers[i] = this._types.getTypeParser(desc.dataTypeID, desc.format || "text");
      } else {
        this._parsers[i] = types.getTypeParser(desc.dataTypeID, desc.format || "text");
      }
    }
    this._prebuiltEmptyResultObject = { ...row };
  }
};
var result = Result$1;
const { EventEmitter: EventEmitter$2 } = require$$0$3;
const Result2 = result;
const utils$1 = utils$3;
let Query$1 = class Query extends EventEmitter$2 {
  constructor(config, values, callback) {
    super();
    config = utils$1.normalizeQueryConfig(config, values, callback);
    this.text = config.text;
    this.values = config.values;
    this.rows = config.rows;
    this.types = config.types;
    this.name = config.name;
    this.queryMode = config.queryMode;
    this.binary = config.binary;
    this.portal = config.portal || "";
    this.callback = config.callback;
    this._rowMode = config.rowMode;
    if (process.domain && config.callback) {
      this.callback = process.domain.bind(config.callback);
    }
    this._result = new Result2(this._rowMode, this.types);
    this._results = this._result;
    this._canceledDueToError = false;
  }
  requiresPreparation() {
    if (this.queryMode === "extended") {
      return true;
    }
    if (this.name) {
      return true;
    }
    if (this.rows) {
      return true;
    }
    if (!this.text) {
      return false;
    }
    if (!this.values) {
      return false;
    }
    return this.values.length > 0;
  }
  _checkForMultirow() {
    if (this._result.command) {
      if (!Array.isArray(this._results)) {
        this._results = [this._result];
      }
      this._result = new Result2(this._rowMode, this._result._types);
      this._results.push(this._result);
    }
  }
  // associates row metadata from the supplied
  // message with this query object
  // metadata used when parsing row results
  handleRowDescription(msg) {
    this._checkForMultirow();
    this._result.addFields(msg.fields);
    this._accumulateRows = this.callback || !this.listeners("row").length;
  }
  handleDataRow(msg) {
    let row;
    if (this._canceledDueToError) {
      return;
    }
    try {
      row = this._result.parseRow(msg.fields);
    } catch (err) {
      this._canceledDueToError = err;
      return;
    }
    this.emit("row", row, this._result);
    if (this._accumulateRows) {
      this._result.addRow(row);
    }
  }
  handleCommandComplete(msg, connection2) {
    this._checkForMultirow();
    this._result.addCommandComplete(msg);
    if (this.rows) {
      connection2.sync();
    }
  }
  // if a named prepared statement is created with empty query text
  // the backend will send an emptyQuery message but *not* a command complete message
  // since we pipeline sync immediately after execute we don't need to do anything here
  // unless we have rows specified, in which case we did not pipeline the initial sync call
  handleEmptyQuery(connection2) {
    if (this.rows) {
      connection2.sync();
    }
  }
  handleError(err, connection2) {
    if (this._canceledDueToError) {
      err = this._canceledDueToError;
      this._canceledDueToError = false;
    }
    if (this.callback) {
      return this.callback(err);
    }
    this.emit("error", err);
  }
  handleReadyForQuery(con) {
    if (this._canceledDueToError) {
      return this.handleError(this._canceledDueToError, con);
    }
    if (this.callback) {
      try {
        this.callback(null, this._results);
      } catch (err) {
        process.nextTick(() => {
          throw err;
        });
      }
    }
    this.emit("end", this._results);
  }
  submit(connection2) {
    if (typeof this.text !== "string" && typeof this.name !== "string") {
      return new Error("A query must have either text or a name. Supplying neither is unsupported.");
    }
    const previous = connection2.parsedStatements[this.name];
    if (this.text && previous && this.text !== previous) {
      return new Error(`Prepared statements must be unique - '${this.name}' was used for a different statement`);
    }
    if (this.values && !Array.isArray(this.values)) {
      return new Error("Query values must be an array");
    }
    if (this.requiresPreparation()) {
      connection2.stream.cork && connection2.stream.cork();
      try {
        this.prepare(connection2);
      } finally {
        connection2.stream.uncork && connection2.stream.uncork();
      }
    } else {
      connection2.query(this.text);
    }
    return null;
  }
  hasBeenParsed(connection2) {
    return this.name && connection2.parsedStatements[this.name];
  }
  handlePortalSuspended(connection2) {
    this._getRows(connection2, this.rows);
  }
  _getRows(connection2, rows) {
    connection2.execute({
      portal: this.portal,
      rows
    });
    if (!rows) {
      connection2.sync();
    } else {
      connection2.flush();
    }
  }
  // http://developer.postgresql.org/pgdocs/postgres/protocol-flow.html#PROTOCOL-FLOW-EXT-QUERY
  prepare(connection2) {
    if (!this.hasBeenParsed(connection2)) {
      connection2.parse({
        text: this.text,
        name: this.name,
        types: this.types
      });
    }
    try {
      connection2.bind({
        portal: this.portal,
        statement: this.name,
        values: this.values,
        binary: this.binary,
        valueMapper: utils$1.prepareValue
      });
    } catch (err) {
      connection2.close({ type: "S", name: this.name });
      connection2.sync();
      this.handleError(err, connection2);
      return;
    }
    connection2.describe({
      type: "P",
      name: this.portal || ""
    });
    this._getRows(connection2, this.rows);
  }
  handleCopyInResponse(connection2) {
    connection2.sendCopyFail("No source stream defined");
  }
  handleCopyData(msg, connection2) {
  }
};
var query$2 = Query$1;
var dist = {};
var messages = {};
Object.defineProperty(messages, "__esModule", { value: true });
messages.NoticeMessage = messages.DataRowMessage = messages.CommandCompleteMessage = messages.ReadyForQueryMessage = messages.NotificationResponseMessage = messages.BackendKeyDataMessage = messages.AuthenticationMD5Password = messages.ParameterStatusMessage = messages.ParameterDescriptionMessage = messages.RowDescriptionMessage = messages.Field = messages.CopyResponse = messages.CopyDataMessage = messages.DatabaseError = messages.copyDone = messages.emptyQuery = messages.replicationStart = messages.portalSuspended = messages.noData = messages.closeComplete = messages.bindComplete = messages.parseComplete = void 0;
messages.parseComplete = {
  name: "parseComplete",
  length: 5
};
messages.bindComplete = {
  name: "bindComplete",
  length: 5
};
messages.closeComplete = {
  name: "closeComplete",
  length: 5
};
messages.noData = {
  name: "noData",
  length: 5
};
messages.portalSuspended = {
  name: "portalSuspended",
  length: 5
};
messages.replicationStart = {
  name: "replicationStart",
  length: 4
};
messages.emptyQuery = {
  name: "emptyQuery",
  length: 4
};
messages.copyDone = {
  name: "copyDone",
  length: 4
};
class DatabaseError extends Error {
  constructor(message, length, name) {
    super(message);
    this.length = length;
    this.name = name;
  }
}
messages.DatabaseError = DatabaseError;
class CopyDataMessage {
  constructor(length, chunk) {
    this.length = length;
    this.chunk = chunk;
    this.name = "copyData";
  }
}
messages.CopyDataMessage = CopyDataMessage;
class CopyResponse {
  constructor(length, name, binary, columnCount) {
    this.length = length;
    this.name = name;
    this.binary = binary;
    this.columnTypes = new Array(columnCount);
  }
}
messages.CopyResponse = CopyResponse;
class Field {
  constructor(name, tableID, columnID, dataTypeID, dataTypeSize, dataTypeModifier, format) {
    this.name = name;
    this.tableID = tableID;
    this.columnID = columnID;
    this.dataTypeID = dataTypeID;
    this.dataTypeSize = dataTypeSize;
    this.dataTypeModifier = dataTypeModifier;
    this.format = format;
  }
}
messages.Field = Field;
class RowDescriptionMessage {
  constructor(length, fieldCount) {
    this.length = length;
    this.fieldCount = fieldCount;
    this.name = "rowDescription";
    this.fields = new Array(this.fieldCount);
  }
}
messages.RowDescriptionMessage = RowDescriptionMessage;
class ParameterDescriptionMessage {
  constructor(length, parameterCount) {
    this.length = length;
    this.parameterCount = parameterCount;
    this.name = "parameterDescription";
    this.dataTypeIDs = new Array(this.parameterCount);
  }
}
messages.ParameterDescriptionMessage = ParameterDescriptionMessage;
class ParameterStatusMessage {
  constructor(length, parameterName, parameterValue) {
    this.length = length;
    this.parameterName = parameterName;
    this.parameterValue = parameterValue;
    this.name = "parameterStatus";
  }
}
messages.ParameterStatusMessage = ParameterStatusMessage;
class AuthenticationMD5Password {
  constructor(length, salt) {
    this.length = length;
    this.salt = salt;
    this.name = "authenticationMD5Password";
  }
}
messages.AuthenticationMD5Password = AuthenticationMD5Password;
class BackendKeyDataMessage {
  constructor(length, processID, secretKey) {
    this.length = length;
    this.processID = processID;
    this.secretKey = secretKey;
    this.name = "backendKeyData";
  }
}
messages.BackendKeyDataMessage = BackendKeyDataMessage;
class NotificationResponseMessage {
  constructor(length, processId, channel, payload) {
    this.length = length;
    this.processId = processId;
    this.channel = channel;
    this.payload = payload;
    this.name = "notification";
  }
}
messages.NotificationResponseMessage = NotificationResponseMessage;
class ReadyForQueryMessage {
  constructor(length, status) {
    this.length = length;
    this.status = status;
    this.name = "readyForQuery";
  }
}
messages.ReadyForQueryMessage = ReadyForQueryMessage;
class CommandCompleteMessage {
  constructor(length, text) {
    this.length = length;
    this.text = text;
    this.name = "commandComplete";
  }
}
messages.CommandCompleteMessage = CommandCompleteMessage;
class DataRowMessage {
  constructor(length, fields) {
    this.length = length;
    this.fields = fields;
    this.name = "dataRow";
    this.fieldCount = fields.length;
  }
}
messages.DataRowMessage = DataRowMessage;
class NoticeMessage {
  constructor(length, message) {
    this.length = length;
    this.message = message;
    this.name = "notice";
  }
}
messages.NoticeMessage = NoticeMessage;
var serializer = {};
var bufferWriter = {};
Object.defineProperty(bufferWriter, "__esModule", { value: true });
bufferWriter.Writer = void 0;
class Writer {
  constructor(size = 256) {
    this.size = size;
    this.offset = 5;
    this.headerPosition = 0;
    this.buffer = Buffer.allocUnsafe(size);
  }
  ensure(size) {
    const remaining = this.buffer.length - this.offset;
    if (remaining < size) {
      const oldBuffer = this.buffer;
      const newSize = oldBuffer.length + (oldBuffer.length >> 1) + size;
      this.buffer = Buffer.allocUnsafe(newSize);
      oldBuffer.copy(this.buffer);
    }
  }
  addInt32(num) {
    this.ensure(4);
    this.buffer[this.offset++] = num >>> 24 & 255;
    this.buffer[this.offset++] = num >>> 16 & 255;
    this.buffer[this.offset++] = num >>> 8 & 255;
    this.buffer[this.offset++] = num >>> 0 & 255;
    return this;
  }
  addInt16(num) {
    this.ensure(2);
    this.buffer[this.offset++] = num >>> 8 & 255;
    this.buffer[this.offset++] = num >>> 0 & 255;
    return this;
  }
  addCString(string) {
    if (!string) {
      this.ensure(1);
    } else {
      const len = Buffer.byteLength(string);
      this.ensure(len + 1);
      this.buffer.write(string, this.offset, "utf-8");
      this.offset += len;
    }
    this.buffer[this.offset++] = 0;
    return this;
  }
  addString(string = "") {
    const len = Buffer.byteLength(string);
    this.ensure(len);
    this.buffer.write(string, this.offset);
    this.offset += len;
    return this;
  }
  // Write an Int32 byte-length prefix immediately followed by the string's UTF-8
  // bytes. Postgres' Bind wire format prefixes every parameter with its length,
  // and doing it in one method computes Buffer.byteLength ONCE — the previous
  // `addInt32(Buffer.byteLength(s)).addString(s)` pairing scanned the string
  // three times (byteLength for the prefix, byteLength again inside addString,
  // then the encode), which is costly for large text parameters.
  addInt32PrefixedString(string) {
    const len = Buffer.byteLength(string);
    this.ensure(4 + len);
    const buffer = this.buffer;
    let offset = this.offset;
    buffer[offset++] = len >>> 24 & 255;
    buffer[offset++] = len >>> 16 & 255;
    buffer[offset++] = len >>> 8 & 255;
    buffer[offset++] = len >>> 0 & 255;
    buffer.write(string, offset, "utf-8");
    this.offset = offset + len;
    return this;
  }
  add(otherBuffer) {
    this.ensure(otherBuffer.length);
    otherBuffer.copy(this.buffer, this.offset);
    this.offset += otherBuffer.length;
    return this;
  }
  join(code) {
    if (code) {
      this.buffer[this.headerPosition] = code;
      const length = this.offset - (this.headerPosition + 1);
      this.buffer.writeInt32BE(length, this.headerPosition + 1);
    }
    return this.buffer.slice(code ? 0 : 5, this.offset);
  }
  flush(code) {
    const result2 = this.join(code);
    this.offset = 5;
    this.headerPosition = 0;
    this.buffer = Buffer.allocUnsafe(this.size);
    return result2;
  }
  clear() {
    this.offset = 5;
    this.headerPosition = 0;
  }
}
bufferWriter.Writer = Writer;
Object.defineProperty(serializer, "__esModule", { value: true });
serializer.serialize = void 0;
const buffer_writer_1 = bufferWriter;
const writer = new buffer_writer_1.Writer();
const startup = (opts) => {
  writer.addInt16(3).addInt16(0);
  for (const key of Object.keys(opts)) {
    writer.addCString(key).addCString(opts[key]);
  }
  writer.addCString("client_encoding").addCString("UTF8");
  const bodyBuffer = writer.addCString("").flush();
  const length = bodyBuffer.length + 4;
  return new buffer_writer_1.Writer().addInt32(length).add(bodyBuffer).flush();
};
const requestSsl = () => {
  const response = Buffer.allocUnsafe(8);
  response.writeInt32BE(8, 0);
  response.writeInt32BE(80877103, 4);
  return response;
};
const password = (password2) => {
  return writer.addCString(password2).flush(
    112
    /* code.startup */
  );
};
const sendSASLInitialResponseMessage = function(mechanism, initialResponse) {
  writer.addCString(mechanism).addInt32PrefixedString(initialResponse);
  return writer.flush(
    112
    /* code.startup */
  );
};
const sendSCRAMClientFinalMessage = function(additionalData) {
  return writer.addString(additionalData).flush(
    112
    /* code.startup */
  );
};
const query$1 = (text) => {
  return writer.addCString(text).flush(
    81
    /* code.query */
  );
};
const emptyArray = [];
const parse$1 = (query2) => {
  const name = query2.name || "";
  if (name.length > 63) {
    console.error("Warning! Postgres only supports 63 characters for query names.");
    console.error("You supplied %s (%s)", name, name.length);
    console.error("This can cause conflicts and silent errors executing queries");
  }
  const types2 = query2.types || emptyArray;
  const len = types2.length;
  const buffer = writer.addCString(name).addCString(query2.text).addInt16(len);
  for (let i = 0; i < len; i++) {
    buffer.addInt32(types2[i]);
  }
  return writer.flush(
    80
    /* code.parse */
  );
};
const paramWriter = new buffer_writer_1.Writer();
const writeValues = function(values, valueMapper) {
  for (let i = 0; i < values.length; i++) {
    const mappedVal = valueMapper ? valueMapper(values[i], i) : values[i];
    if (mappedVal == null) {
      writer.addInt16(
        0
        /* ParamType.STRING */
      );
      paramWriter.addInt32(-1);
    } else if (mappedVal instanceof Buffer) {
      writer.addInt16(
        1
        /* ParamType.BINARY */
      );
      paramWriter.addInt32(mappedVal.length);
      paramWriter.add(mappedVal);
    } else {
      writer.addInt16(
        0
        /* ParamType.STRING */
      );
      paramWriter.addInt32PrefixedString(mappedVal);
    }
  }
};
const bind = (config = {}) => {
  const portal = config.portal || "";
  const statement = config.statement || "";
  const binary = config.binary || false;
  const values = config.values || emptyArray;
  const len = values.length;
  writer.addCString(portal).addCString(statement);
  writer.addInt16(len);
  try {
    writeValues(values, config.valueMapper);
  } catch (err) {
    writer.clear();
    paramWriter.clear();
    throw err;
  }
  writer.addInt16(len);
  writer.add(paramWriter.flush());
  writer.addInt16(1);
  writer.addInt16(
    binary ? 1 : 0
    /* ParamType.STRING */
  );
  return writer.flush(
    66
    /* code.bind */
  );
};
const emptyExecute = Buffer.from([69, 0, 0, 0, 9, 0, 0, 0, 0, 0]);
const execute = (config) => {
  if (!config || !config.portal && !config.rows) {
    return emptyExecute;
  }
  const portal = config.portal || "";
  const rows = config.rows || 0;
  const portalLength = Buffer.byteLength(portal);
  const len = 4 + portalLength + 1 + 4;
  const buff = Buffer.allocUnsafe(1 + len);
  buff[0] = 69;
  buff.writeInt32BE(len, 1);
  buff.write(portal, 5, "utf-8");
  buff[portalLength + 5] = 0;
  buff.writeUInt32BE(rows, buff.length - 4);
  return buff;
};
const cancel = (processID, secretKey) => {
  const buffer = Buffer.allocUnsafe(16);
  buffer.writeInt32BE(16, 0);
  buffer.writeInt16BE(1234, 4);
  buffer.writeInt16BE(5678, 6);
  buffer.writeInt32BE(processID, 8);
  buffer.writeInt32BE(secretKey, 12);
  return buffer;
};
const cstringMessage = (code, string) => {
  const stringLen = Buffer.byteLength(string);
  const len = 4 + stringLen + 1;
  const buffer = Buffer.allocUnsafe(1 + len);
  buffer[0] = code;
  buffer.writeInt32BE(len, 1);
  buffer.write(string, 5, "utf-8");
  buffer[len] = 0;
  return buffer;
};
const emptyDescribePortal = writer.addCString("P").flush(
  68
  /* code.describe */
);
const emptyDescribeStatement = writer.addCString("S").flush(
  68
  /* code.describe */
);
const describe = (msg) => {
  return msg.name ? cstringMessage(68, `${msg.type}${msg.name || ""}`) : msg.type === "P" ? emptyDescribePortal : emptyDescribeStatement;
};
const close = (msg) => {
  const text = `${msg.type}${msg.name || ""}`;
  return cstringMessage(67, text);
};
const copyData = (chunk) => {
  return writer.add(chunk).flush(
    100
    /* code.copyFromChunk */
  );
};
const copyFail = (message) => {
  return cstringMessage(102, message);
};
const codeOnlyBuffer = (code) => Buffer.from([code, 0, 0, 0, 4]);
const flushBuffer$1 = codeOnlyBuffer(
  72
  /* code.flush */
);
const syncBuffer$1 = codeOnlyBuffer(
  83
  /* code.sync */
);
const endBuffer$1 = codeOnlyBuffer(
  88
  /* code.end */
);
const copyDoneBuffer = codeOnlyBuffer(
  99
  /* code.copyDone */
);
const serialize$1 = {
  startup,
  password,
  requestSsl,
  sendSASLInitialResponseMessage,
  sendSCRAMClientFinalMessage,
  query: query$1,
  parse: parse$1,
  bind,
  execute,
  describe,
  close,
  flush: () => flushBuffer$1,
  sync: () => syncBuffer$1,
  end: () => endBuffer$1,
  copyData,
  copyDone: () => copyDoneBuffer,
  copyFail,
  cancel
};
serializer.serialize = serialize$1;
var parser = {};
var bufferReader = {};
Object.defineProperty(bufferReader, "__esModule", { value: true });
bufferReader.BufferReader = void 0;
class BufferReader {
  constructor(offset = 0) {
    this.offset = offset;
    this.buffer = Buffer.allocUnsafe(0);
    this.encoding = "utf-8";
  }
  setBuffer(offset, buffer) {
    this.offset = offset;
    this.buffer = buffer;
  }
  int16() {
    const result2 = this.buffer.readInt16BE(this.offset);
    this.offset += 2;
    return result2;
  }
  byte() {
    const result2 = this.buffer[this.offset];
    this.offset++;
    return result2;
  }
  int32() {
    const result2 = this.buffer.readInt32BE(this.offset);
    this.offset += 4;
    return result2;
  }
  uint32() {
    const result2 = this.buffer.readUInt32BE(this.offset);
    this.offset += 4;
    return result2;
  }
  string(length) {
    const result2 = this.buffer.toString(this.encoding, this.offset, this.offset + length);
    this.offset += length;
    return result2;
  }
  cstring() {
    const start = this.offset;
    let end = start;
    while (this.buffer[end++]) {
    }
    this.offset = end;
    return this.buffer.toString(this.encoding, start, end - 1);
  }
  bytes(length) {
    const result2 = this.buffer.slice(this.offset, this.offset + length);
    this.offset += length;
    return result2;
  }
}
bufferReader.BufferReader = BufferReader;
Object.defineProperty(parser, "__esModule", { value: true });
parser.Parser = void 0;
const messages_1 = messages;
const buffer_reader_1 = bufferReader;
const CODE_LENGTH = 1;
const LEN_LENGTH = 4;
const HEADER_LENGTH = CODE_LENGTH + LEN_LENGTH;
const LATEINIT_LENGTH = -1;
const emptyBuffer = Buffer.allocUnsafe(0);
class Parser {
  constructor(opts) {
    this.buffer = emptyBuffer;
    this.bufferLength = 0;
    this.bufferOffset = 0;
    this.reader = new buffer_reader_1.BufferReader();
    if ((opts === null || opts === void 0 ? void 0 : opts.mode) === "binary") {
      throw new Error("Binary mode not supported yet");
    }
    this.mode = (opts === null || opts === void 0 ? void 0 : opts.mode) || "text";
  }
  parse(buffer, callback) {
    this.mergeBuffer(buffer);
    const bufferFullLength = this.bufferOffset + this.bufferLength;
    let offset = this.bufferOffset;
    while (offset + HEADER_LENGTH <= bufferFullLength) {
      const code = this.buffer[offset];
      const length = this.buffer.readUInt32BE(offset + CODE_LENGTH);
      const fullMessageLength = CODE_LENGTH + length;
      if (fullMessageLength + offset <= bufferFullLength) {
        const message = this.handlePacket(offset + HEADER_LENGTH, code, length, this.buffer);
        callback(message);
        offset += fullMessageLength;
      } else {
        break;
      }
    }
    if (offset === bufferFullLength) {
      this.buffer = emptyBuffer;
      this.bufferLength = 0;
      this.bufferOffset = 0;
    } else {
      this.bufferLength = bufferFullLength - offset;
      this.bufferOffset = offset;
    }
  }
  mergeBuffer(buffer) {
    if (this.bufferLength > 0) {
      const newLength = this.bufferLength + buffer.byteLength;
      const newFullLength = newLength + this.bufferOffset;
      if (newFullLength > this.buffer.byteLength) {
        let newBuffer;
        if (newLength <= this.buffer.byteLength && this.bufferOffset >= this.bufferLength) {
          newBuffer = this.buffer;
        } else {
          let newBufferLength = this.buffer.byteLength * 2;
          while (newLength >= newBufferLength) {
            newBufferLength *= 2;
          }
          newBuffer = Buffer.allocUnsafe(newBufferLength);
        }
        this.buffer.copy(newBuffer, 0, this.bufferOffset, this.bufferOffset + this.bufferLength);
        this.buffer = newBuffer;
        this.bufferOffset = 0;
      }
      buffer.copy(this.buffer, this.bufferOffset + this.bufferLength);
      this.bufferLength = newLength;
    } else {
      this.buffer = buffer;
      this.bufferOffset = 0;
      this.bufferLength = buffer.byteLength;
    }
  }
  handlePacket(offset, code, length, bytes) {
    const { reader } = this;
    reader.setBuffer(offset, bytes);
    let message;
    switch (code) {
      case 50:
        message = messages_1.bindComplete;
        break;
      case 49:
        message = messages_1.parseComplete;
        break;
      case 51:
        message = messages_1.closeComplete;
        break;
      case 110:
        message = messages_1.noData;
        break;
      case 115:
        message = messages_1.portalSuspended;
        break;
      case 99:
        message = messages_1.copyDone;
        break;
      case 87:
        message = messages_1.replicationStart;
        break;
      case 73:
        message = messages_1.emptyQuery;
        break;
      case 68:
        message = parseDataRowMessage(reader);
        break;
      case 67:
        message = parseCommandCompleteMessage(reader);
        break;
      case 90:
        message = parseReadyForQueryMessage(reader);
        break;
      case 65:
        message = parseNotificationMessage(reader);
        break;
      case 82:
        message = parseAuthenticationResponse(reader, length);
        break;
      case 83:
        message = parseParameterStatusMessage(reader);
        break;
      case 75:
        message = parseBackendKeyData(reader);
        break;
      case 69:
        message = parseErrorMessage(reader, "error");
        break;
      case 78:
        message = parseErrorMessage(reader, "notice");
        break;
      case 84:
        message = parseRowDescriptionMessage(reader);
        break;
      case 116:
        message = parseParameterDescriptionMessage(reader);
        break;
      case 71:
        message = parseCopyInMessage(reader);
        break;
      case 72:
        message = parseCopyOutMessage(reader);
        break;
      case 100:
        message = parseCopyData(reader, length);
        break;
      default:
        return new messages_1.DatabaseError("received invalid response: " + code.toString(16), length, "error");
    }
    reader.setBuffer(0, emptyBuffer);
    message.length = length;
    return message;
  }
}
parser.Parser = Parser;
const parseReadyForQueryMessage = (reader) => {
  const status = reader.string(1);
  return new messages_1.ReadyForQueryMessage(LATEINIT_LENGTH, status);
};
const parseCommandCompleteMessage = (reader) => {
  const text = reader.cstring();
  return new messages_1.CommandCompleteMessage(LATEINIT_LENGTH, text);
};
const parseCopyData = (reader, length) => {
  const chunk = reader.bytes(length - 4);
  return new messages_1.CopyDataMessage(LATEINIT_LENGTH, chunk);
};
const parseCopyInMessage = (reader) => parseCopyMessage(reader, "copyInResponse");
const parseCopyOutMessage = (reader) => parseCopyMessage(reader, "copyOutResponse");
const parseCopyMessage = (reader, messageName) => {
  const isBinary = reader.byte() !== 0;
  const columnCount = reader.int16();
  const message = new messages_1.CopyResponse(LATEINIT_LENGTH, messageName, isBinary, columnCount);
  for (let i = 0; i < columnCount; i++) {
    message.columnTypes[i] = reader.int16();
  }
  return message;
};
const parseNotificationMessage = (reader) => {
  const processId = reader.int32();
  const channel = reader.cstring();
  const payload = reader.cstring();
  return new messages_1.NotificationResponseMessage(LATEINIT_LENGTH, processId, channel, payload);
};
const parseRowDescriptionMessage = (reader) => {
  const fieldCount = reader.int16();
  const message = new messages_1.RowDescriptionMessage(LATEINIT_LENGTH, fieldCount);
  for (let i = 0; i < fieldCount; i++) {
    message.fields[i] = parseField(reader);
  }
  return message;
};
const parseField = (reader) => {
  const name = reader.cstring();
  const tableID = reader.uint32();
  const columnID = reader.int16();
  const dataTypeID = reader.uint32();
  const dataTypeSize = reader.int16();
  const dataTypeModifier = reader.int32();
  const mode = reader.int16() === 0 ? "text" : "binary";
  return new messages_1.Field(name, tableID, columnID, dataTypeID, dataTypeSize, dataTypeModifier, mode);
};
const parseParameterDescriptionMessage = (reader) => {
  const parameterCount = reader.int16();
  const message = new messages_1.ParameterDescriptionMessage(LATEINIT_LENGTH, parameterCount);
  for (let i = 0; i < parameterCount; i++) {
    message.dataTypeIDs[i] = reader.int32();
  }
  return message;
};
const parseDataRowMessage = (reader) => {
  const fieldCount = reader.int16();
  const fields = new Array(fieldCount);
  for (let i = 0; i < fieldCount; i++) {
    const len = reader.int32();
    fields[i] = len === -1 ? null : reader.string(len);
  }
  return new messages_1.DataRowMessage(LATEINIT_LENGTH, fields);
};
const parseParameterStatusMessage = (reader) => {
  const name = reader.cstring();
  const value = reader.cstring();
  return new messages_1.ParameterStatusMessage(LATEINIT_LENGTH, name, value);
};
const parseBackendKeyData = (reader) => {
  const processID = reader.int32();
  const secretKey = reader.int32();
  return new messages_1.BackendKeyDataMessage(LATEINIT_LENGTH, processID, secretKey);
};
const parseAuthenticationResponse = (reader, length) => {
  const code = reader.int32();
  const message = {
    name: "authenticationOk",
    length
  };
  switch (code) {
    case 0:
      break;
    case 3:
      if (message.length === 8) {
        message.name = "authenticationCleartextPassword";
      }
      break;
    case 5:
      if (message.length === 12) {
        message.name = "authenticationMD5Password";
        const salt = reader.bytes(4);
        return new messages_1.AuthenticationMD5Password(LATEINIT_LENGTH, salt);
      }
      break;
    case 10:
      {
        message.name = "authenticationSASL";
        message.mechanisms = [];
        let mechanism;
        do {
          mechanism = reader.cstring();
          if (mechanism) {
            message.mechanisms.push(mechanism);
          }
        } while (mechanism);
      }
      break;
    case 11:
      message.name = "authenticationSASLContinue";
      message.data = reader.string(length - 8);
      break;
    case 12:
      message.name = "authenticationSASLFinal";
      message.data = reader.string(length - 8);
      break;
    default:
      throw new Error("Unknown authenticationOk message type " + code);
  }
  return message;
};
const parseErrorMessage = (reader, name) => {
  const fields = {};
  let fieldType = reader.string(1);
  while (fieldType !== "\0") {
    fields[fieldType] = reader.cstring();
    fieldType = reader.string(1);
  }
  const messageValue = fields.M;
  const message = name === "notice" ? new messages_1.NoticeMessage(LATEINIT_LENGTH, messageValue) : new messages_1.DatabaseError(messageValue, LATEINIT_LENGTH, name);
  message.severity = fields.S;
  message.code = fields.C;
  message.detail = fields.D;
  message.hint = fields.H;
  message.position = fields.P;
  message.internalPosition = fields.p;
  message.internalQuery = fields.q;
  message.where = fields.W;
  message.schema = fields.s;
  message.table = fields.t;
  message.column = fields.c;
  message.dataType = fields.d;
  message.constraint = fields.n;
  message.file = fields.F;
  message.line = fields.L;
  message.routine = fields.R;
  return message;
};
(function(exports) {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.DatabaseError = exports.serialize = void 0;
  exports.parse = parse2;
  const messages_12 = messages;
  Object.defineProperty(exports, "DatabaseError", { enumerable: true, get: function() {
    return messages_12.DatabaseError;
  } });
  const serializer_1 = serializer;
  Object.defineProperty(exports, "serialize", { enumerable: true, get: function() {
    return serializer_1.serialize;
  } });
  const parser_1 = parser;
  function parse2(stream2, callback) {
    const parser2 = new parser_1.Parser();
    stream2.on("data", (buffer) => parser2.parse(buffer, callback));
    return new Promise((resolve) => stream2.on("end", () => resolve()));
  }
})(dist);
var empty = {};
var hasRequiredEmpty;
function requireEmpty() {
  if (hasRequiredEmpty) return empty;
  hasRequiredEmpty = 1;
  Object.defineProperty(empty, "__esModule", { value: true });
  empty.default = {};
  return empty;
}
const { getStream: getStream$1, getSecureStream } = getStreamFuncs();
var stream$1 = {
  /**
   * Get a socket stream compatible with the current runtime environment.
   * @returns {Duplex}
   */
  getStream: getStream$1,
  /**
   * Get a TLS secured socket, compatible with the current environment,
   * using the socket and other settings given in `options`.
   * @returns {Duplex}
   */
  getSecureStream
};
function getNodejsStreamFuncs() {
  function getStream2(ssl) {
    const net = require$$0$4;
    return new net.Socket();
  }
  function getSecureStream2(options) {
    const tls = require$$1$1;
    return tls.connect(options);
  }
  return {
    getStream: getStream2,
    getSecureStream: getSecureStream2
  };
}
function getCloudflareStreamFuncs() {
  function getStream2(ssl) {
    const { CloudflareSocket } = requireEmpty();
    return new CloudflareSocket(ssl);
  }
  function getSecureStream2(options) {
    options.socket.startTls(options);
    return options.socket;
  }
  return {
    getStream: getStream2,
    getSecureStream: getSecureStream2
  };
}
function isCloudflareRuntime() {
  if (typeof navigator === "object" && navigator !== null && typeof navigator.userAgent === "string") {
    return navigator.userAgent === "Cloudflare-Workers";
  }
  if (typeof Response === "function") {
    const resp = new Response(null, { cf: { thing: true } });
    if (typeof resp.cf === "object" && resp.cf !== null && resp.cf.thing) {
      return true;
    }
  }
  return false;
}
function getStreamFuncs() {
  if (isCloudflareRuntime()) {
    return getCloudflareStreamFuncs();
  }
  return getNodejsStreamFuncs();
}
const EventEmitter$1 = require$$0$3.EventEmitter;
const { parse, serialize } = dist;
const stream = stream$1;
const { getStream } = stream;
const flushBuffer = serialize.flush();
const syncBuffer = serialize.sync();
const endBuffer = serialize.end();
let Connection$1 = class Connection extends EventEmitter$1 {
  constructor(config) {
    super();
    config = config || {};
    this.stream = config.stream || getStream(config.ssl);
    if (typeof this.stream === "function") {
      this.stream = this.stream(config);
    }
    this._keepAlive = config.keepAlive;
    this._keepAliveInitialDelayMillis = config.keepAliveInitialDelayMillis;
    this.parsedStatements = {};
    this.ssl = config.ssl || false;
    this.sslNegotiation = config.sslNegotiation || "postgres";
    this._ending = false;
    this._emitMessage = false;
    const self2 = this;
    this.on("newListener", function(eventName) {
      if (eventName === "message") {
        self2._emitMessage = true;
      }
    });
  }
  connect(port, host) {
    const self2 = this;
    this._connecting = true;
    this.stream.setNoDelay(true);
    this.stream.connect(port, host);
    this.stream.once("connect", function() {
      if (self2._keepAlive) {
        self2.stream.setKeepAlive(true, self2._keepAliveInitialDelayMillis);
      }
      self2.emit("connect");
    });
    const reportStreamError = function(error) {
      if (self2._ending && (error.code === "ECONNRESET" || error.code === "EPIPE")) {
        return;
      }
      self2.emit("error", error);
    };
    this.stream.on("error", reportStreamError);
    this.stream.on("close", function() {
      self2.emit("end");
    });
    if (!this.ssl) {
      return this.attachListeners(this.stream);
    }
    if (this.sslNegotiation === "direct") {
      return this.stream.once("connect", function() {
        self2.upgradeToSSL(host, reportStreamError);
      });
    }
    this.stream.once("data", function(buffer) {
      const responseCode = buffer.toString("utf8");
      switch (responseCode) {
        case "S":
          break;
        case "N":
          self2.stream.end();
          return self2.emit("error", new Error("The server does not support SSL connections"));
        default:
          self2.stream.end();
          return self2.emit("error", new Error("There was an error establishing an SSL connection"));
      }
      self2.upgradeToSSL(host, reportStreamError);
    });
  }
  upgradeToSSL(host, reportStreamError) {
    const self2 = this;
    const options = {
      socket: self2.stream
    };
    if (self2.ssl !== true) {
      Object.assign(options, self2.ssl);
      if ("key" in self2.ssl) {
        options.key = self2.ssl.key;
      }
    }
    if (self2.sslNegotiation === "direct") {
      options.ALPNProtocols = ["postgresql"];
    }
    const net = require$$0$4;
    if (net.isIP && net.isIP(host) === 0) {
      options.servername = host;
    }
    try {
      self2.stream = stream.getSecureStream(options);
    } catch (err) {
      return self2.emit("error", err);
    }
    self2.attachListeners(self2.stream);
    self2.stream.on("error", reportStreamError);
    self2.emit("sslconnect");
  }
  attachListeners(stream2) {
    parse(stream2, (msg) => {
      const eventName = msg.name === "error" ? "errorMessage" : msg.name;
      if (this._emitMessage) {
        this.emit("message", msg);
      }
      this.emit(eventName, msg);
    });
  }
  requestSsl() {
    this.stream.write(serialize.requestSsl());
  }
  startup(config) {
    this.stream.write(serialize.startup(config));
  }
  cancel(processID, secretKey) {
    this._send(serialize.cancel(processID, secretKey));
  }
  password(password2) {
    this._send(serialize.password(password2));
  }
  sendSASLInitialResponseMessage(mechanism, initialResponse) {
    this._send(serialize.sendSASLInitialResponseMessage(mechanism, initialResponse));
  }
  sendSCRAMClientFinalMessage(additionalData) {
    this._send(serialize.sendSCRAMClientFinalMessage(additionalData));
  }
  _send(buffer) {
    if (!this.stream.writable) {
      return false;
    }
    return this.stream.write(buffer);
  }
  query(text) {
    this._send(serialize.query(text));
  }
  // send parse message
  parse(query2) {
    this._send(serialize.parse(query2));
  }
  // send bind message
  bind(config) {
    this._send(serialize.bind(config));
  }
  // send execute message
  execute(config) {
    this._send(serialize.execute(config));
  }
  flush() {
    if (this.stream.writable) {
      this.stream.write(flushBuffer);
    }
  }
  sync() {
    this._ending = true;
    this._send(syncBuffer);
  }
  ref() {
    this.stream.ref();
  }
  unref() {
    this.stream.unref();
  }
  end() {
    this._ending = true;
    if (!this._connecting || !this.stream.writable) {
      this.stream.end();
      return;
    }
    return this.stream.write(endBuffer, () => {
      this.stream.end();
    });
  }
  close(msg) {
    this._send(serialize.close(msg));
  }
  describe(msg) {
    this._send(serialize.describe(msg));
  }
  sendCopyFromChunk(chunk) {
    this._send(serialize.copyData(chunk));
  }
  endCopyFrom() {
    this._send(serialize.copyDone());
  }
  sendCopyFail(msg) {
    this._send(serialize.copyFail(msg));
  }
};
var connection = Connection$1;
var lib = { exports: {} };
var helper = { exports: {} };
var split2;
var hasRequiredSplit2;
function requireSplit2() {
  if (hasRequiredSplit2) return split2;
  hasRequiredSplit2 = 1;
  const { Transform } = require$$0$5;
  const { StringDecoder } = require$$1$2;
  const kLast = Symbol("last");
  const kDecoder = Symbol("decoder");
  function transform(chunk, enc, cb) {
    let list;
    if (this.overflow) {
      const buf = this[kDecoder].write(chunk);
      list = buf.split(this.matcher);
      if (list.length === 1) return cb();
      list.shift();
      this.overflow = false;
    } else {
      this[kLast] += this[kDecoder].write(chunk);
      list = this[kLast].split(this.matcher);
    }
    this[kLast] = list.pop();
    for (let i = 0; i < list.length; i++) {
      try {
        push(this, this.mapper(list[i]));
      } catch (error) {
        return cb(error);
      }
    }
    this.overflow = this[kLast].length > this.maxLength;
    if (this.overflow && !this.skipOverflow) {
      cb(new Error("maximum buffer reached"));
      return;
    }
    cb();
  }
  function flush(cb) {
    this[kLast] += this[kDecoder].end();
    if (this[kLast]) {
      try {
        push(this, this.mapper(this[kLast]));
      } catch (error) {
        return cb(error);
      }
    }
    cb();
  }
  function push(self2, val2) {
    if (val2 !== void 0) {
      self2.push(val2);
    }
  }
  function noop(incoming) {
    return incoming;
  }
  function split(matcher, mapper, options) {
    matcher = matcher || /\r?\n/;
    mapper = mapper || noop;
    options = options || {};
    switch (arguments.length) {
      case 1:
        if (typeof matcher === "function") {
          mapper = matcher;
          matcher = /\r?\n/;
        } else if (typeof matcher === "object" && !(matcher instanceof RegExp) && !matcher[Symbol.split]) {
          options = matcher;
          matcher = /\r?\n/;
        }
        break;
      case 2:
        if (typeof matcher === "function") {
          options = mapper;
          mapper = matcher;
          matcher = /\r?\n/;
        } else if (typeof mapper === "object") {
          options = mapper;
          mapper = noop;
        }
    }
    options = Object.assign({}, options);
    options.autoDestroy = true;
    options.transform = transform;
    options.flush = flush;
    options.readableObjectMode = true;
    const stream2 = new Transform(options);
    stream2[kLast] = "";
    stream2[kDecoder] = new StringDecoder("utf8");
    stream2.matcher = matcher;
    stream2.mapper = mapper;
    stream2.maxLength = options.maxLength;
    stream2.skipOverflow = options.skipOverflow || false;
    stream2.overflow = false;
    stream2._destroy = function(err, cb) {
      this._writableState.errorEmitted = false;
      cb(err);
    };
    return stream2;
  }
  split2 = split;
  return split2;
}
var hasRequiredHelper;
function requireHelper() {
  if (hasRequiredHelper) return helper.exports;
  hasRequiredHelper = 1;
  (function(module) {
    var path2 = require$$0$6, Stream = require$$0$5.Stream, split = requireSplit2(), util = require$$2, defaultPort = 5432, isWin = process.platform === "win32", warnStream = process.stderr;
    var S_IRWXG = 56, S_IRWXO = 7, S_IFMT = 61440, S_IFREG = 32768;
    function isRegFile(mode) {
      return (mode & S_IFMT) == S_IFREG;
    }
    var fieldNames = ["host", "port", "database", "user", "password"];
    var nrOfFields = fieldNames.length;
    var passKey = fieldNames[nrOfFields - 1];
    function warn() {
      var isWritable = warnStream instanceof Stream && true === warnStream.writable;
      if (isWritable) {
        var args = Array.prototype.slice.call(arguments).concat("\n");
        warnStream.write(util.format.apply(util, args));
      }
    }
    Object.defineProperty(module.exports, "isWin", {
      get: function() {
        return isWin;
      },
      set: function(val2) {
        isWin = val2;
      }
    });
    module.exports.warnTo = function(stream2) {
      var old = warnStream;
      warnStream = stream2;
      return old;
    };
    module.exports.getFileName = function(rawEnv) {
      var env = rawEnv || process.env;
      var file = env.PGPASSFILE || (isWin ? path2.join(env.APPDATA || "./", "postgresql", "pgpass.conf") : path2.join(env.HOME || "./", ".pgpass"));
      return file;
    };
    module.exports.usePgPass = function(stats, fname) {
      if (Object.prototype.hasOwnProperty.call(process.env, "PGPASSWORD")) {
        return false;
      }
      if (isWin) {
        return true;
      }
      fname = fname || "<unkn>";
      if (!isRegFile(stats.mode)) {
        warn('WARNING: password file "%s" is not a plain file', fname);
        return false;
      }
      if (stats.mode & (S_IRWXG | S_IRWXO)) {
        warn('WARNING: password file "%s" has group or world access; permissions should be u=rw (0600) or less', fname);
        return false;
      }
      return true;
    };
    var matcher = module.exports.match = function(connInfo, entry) {
      return fieldNames.slice(0, -1).reduce(function(prev, field, idx) {
        if (idx == 1) {
          if (Number(connInfo[field] || defaultPort) === Number(entry[field])) {
            return prev && true;
          }
        }
        return prev && (entry[field] === "*" || entry[field] === connInfo[field]);
      }, true);
    };
    module.exports.getPassword = function(connInfo, stream2, cb) {
      var pass;
      var lineStream = stream2.pipe(split());
      function onLine(line) {
        var entry = parseLine(line);
        if (entry && isValidEntry(entry) && matcher(connInfo, entry)) {
          pass = entry[passKey];
          lineStream.end();
        }
      }
      var onEnd = function() {
        stream2.destroy();
        cb(pass);
      };
      var onErr = function(err) {
        stream2.destroy();
        warn("WARNING: error on reading file: %s", err);
        cb(void 0);
      };
      stream2.on("error", onErr);
      lineStream.on("data", onLine).on("end", onEnd).on("error", onErr);
    };
    var parseLine = module.exports.parseLine = function(line) {
      if (line.length < 11 || line.match(/^\s+#/)) {
        return null;
      }
      var curChar = "";
      var prevChar = "";
      var fieldIdx = 0;
      var startIdx = 0;
      var obj = {};
      var isLastField = false;
      var addToObj = function(idx, i0, i1) {
        var field = line.substring(i0, i1);
        if (!Object.hasOwnProperty.call(process.env, "PGPASS_NO_DEESCAPE")) {
          field = field.replace(/\\([:\\])/g, "$1");
        }
        obj[fieldNames[idx]] = field;
      };
      for (var i = 0; i < line.length - 1; i += 1) {
        curChar = line.charAt(i + 1);
        prevChar = line.charAt(i);
        isLastField = fieldIdx == nrOfFields - 1;
        if (isLastField) {
          addToObj(fieldIdx, startIdx);
          break;
        }
        if (i >= 0 && curChar == ":" && prevChar !== "\\") {
          addToObj(fieldIdx, startIdx, i + 1);
          startIdx = i + 2;
          fieldIdx += 1;
        }
      }
      obj = Object.keys(obj).length === nrOfFields ? obj : null;
      return obj;
    };
    var isValidEntry = module.exports.isValidEntry = function(entry) {
      var rules = {
        // host
        0: function(x) {
          return x.length > 0;
        },
        // port
        1: function(x) {
          if (x === "*") {
            return true;
          }
          x = Number(x);
          return isFinite(x) && x > 0 && x < 9007199254740992 && Math.floor(x) === x;
        },
        // database
        2: function(x) {
          return x.length > 0;
        },
        // username
        3: function(x) {
          return x.length > 0;
        },
        // password
        4: function(x) {
          return x.length > 0;
        }
      };
      for (var idx = 0; idx < fieldNames.length; idx += 1) {
        var rule = rules[idx];
        var value = entry[fieldNames[idx]] || "";
        var res = rule(value);
        if (!res) {
          return false;
        }
      }
      return true;
    };
  })(helper);
  return helper.exports;
}
var hasRequiredLib$1;
function requireLib$1() {
  if (hasRequiredLib$1) return lib.exports;
  hasRequiredLib$1 = 1;
  var fs = require$$0$1, helper2 = requireHelper();
  lib.exports = function(connInfo, cb) {
    var file = helper2.getFileName();
    fs.stat(file, function(err, stat) {
      if (err || !helper2.usePgPass(stat, file)) {
        return cb(void 0);
      }
      var st = fs.createReadStream(file);
      helper2.getPassword(connInfo, st, cb);
    });
  };
  lib.exports.warnTo = helper2.warnTo;
  return lib.exports;
}
const EventEmitter = require$$0$3.EventEmitter;
const utils = utils$3;
const nodeUtils = require$$2;
const sasl = sasl$1;
const TypeOverrides = typeOverrides;
const ConnectionParameters2 = connectionParameters;
const Query2 = query$2;
const defaults = defaultsExports;
const Connection2 = connection;
const crypto = utils$2;
const activeQueryDeprecationNotice = nodeUtils.deprecate(
  () => {
  },
  "Client.activeQuery is deprecated and will be removed in pg@9.0"
);
const queryQueueDeprecationNotice = nodeUtils.deprecate(
  () => {
  },
  "Client.queryQueue is deprecated and will be removed in pg@9.0."
);
const pgPassDeprecationNotice = nodeUtils.deprecate(
  () => {
  },
  "pgpass support is deprecated and will be removed in pg@9.0. You can provide an async function as the password property to the Client/Pool constructor that returns a password instead. Within this function you can call the pgpass module in your own code."
);
const byoPromiseDeprecationNotice = nodeUtils.deprecate(
  () => {
  },
  "Passing a custom Promise implementation to the Client/Pool constructor is deprecated and will be removed in pg@9.0."
);
const queryQueueLengthDeprecationNotice = nodeUtils.deprecate(
  () => {
  },
  "Calling client.query() when the client is already executing a query is deprecated and will be removed in pg@9.0. Use async/await or an external async flow control mechanism instead."
);
function coerceNumberOrDefault(value, defaultValue) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : defaultValue;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    return Number.isFinite(n) ? n : defaultValue;
  }
  return defaultValue;
}
class Client extends EventEmitter {
  constructor(config) {
    super();
    this.connectionParameters = new ConnectionParameters2(config);
    this.user = this.connectionParameters.user;
    this.database = this.connectionParameters.database;
    this.port = this.connectionParameters.port;
    this.host = this.connectionParameters.host;
    Object.defineProperty(this, "password", {
      configurable: true,
      enumerable: false,
      writable: true,
      value: this.connectionParameters.password
    });
    this.replication = this.connectionParameters.replication;
    const c = config || {};
    if (c.Promise) {
      byoPromiseDeprecationNotice();
    }
    this._Promise = c.Promise || commonjsGlobal.Promise;
    this._types = new TypeOverrides(c.types);
    this._ending = false;
    this._ended = false;
    this._connecting = false;
    this._connected = false;
    this._connectionError = false;
    this._queryable = true;
    this._activeQuery = null;
    this._txStatus = null;
    this.enableChannelBinding = Boolean(c.enableChannelBinding);
    this.scramMaxIterations = coerceNumberOrDefault(c.scramMaxIterations, sasl.DEFAULT_MAX_SCRAM_ITERATIONS);
    this.connection = c.connection || new Connection2({
      stream: c.stream,
      ssl: this.connectionParameters.ssl,
      sslNegotiation: this.connectionParameters.sslnegotiation,
      keepAlive: c.keepAlive || false,
      keepAliveInitialDelayMillis: c.keepAliveInitialDelayMillis || 0,
      encoding: this.connectionParameters.client_encoding || "utf8"
    });
    this._queryQueue = [];
    this.binary = c.binary || defaults.binary;
    this.processID = null;
    this.secretKey = null;
    this.ssl = this.connectionParameters.ssl || false;
    this.sslNegotiation = this.connectionParameters.sslnegotiation || "postgres";
    if (this.ssl && this.ssl.key) {
      Object.defineProperty(this.ssl, "key", {
        enumerable: false
      });
    }
    this._connectionTimeoutMillis = c.connectionTimeoutMillis || 0;
  }
  get activeQuery() {
    activeQueryDeprecationNotice();
    return this._activeQuery;
  }
  set activeQuery(val2) {
    activeQueryDeprecationNotice();
    this._activeQuery = val2;
  }
  _getActiveQuery() {
    return this._activeQuery;
  }
  _errorAllQueries(err) {
    const enqueueError = (query2) => {
      process.nextTick(() => {
        query2.handleError(err, this.connection);
      });
    };
    const activeQuery = this._getActiveQuery();
    if (activeQuery) {
      enqueueError(activeQuery);
      this._activeQuery = null;
    }
    this._queryQueue.forEach(enqueueError);
    this._queryQueue.length = 0;
  }
  _connect(callback) {
    const self2 = this;
    const con = this.connection;
    this._connectionCallback = callback;
    if (this._connecting || this._connected) {
      const err = new Error("Client has already been connected. You cannot reuse a client.");
      process.nextTick(() => {
        callback(err);
      });
      return;
    }
    this._connecting = true;
    if (this._connectionTimeoutMillis > 0) {
      this.connectionTimeoutHandle = setTimeout(() => {
        con._ending = true;
        con.stream.destroy(new Error("timeout expired"));
      }, this._connectionTimeoutMillis);
      if (this.connectionTimeoutHandle.unref) {
        this.connectionTimeoutHandle.unref();
      }
    }
    if (this.host && this.host.indexOf("/") === 0) {
      con.connect(this.host + "/.s.PGSQL." + this.port);
    } else {
      con.connect(this.port, this.host);
    }
    con.on("connect", function() {
      if (self2.ssl) {
        if (self2.sslNegotiation !== "direct") {
          con.requestSsl();
        }
      } else {
        con.startup(self2.getStartupConf());
      }
    });
    con.on("sslconnect", function() {
      con.startup(self2.getStartupConf());
    });
    this._attachListeners(con);
    con.once("end", () => {
      const error = this._ending ? new Error("Connection terminated") : new Error("Connection terminated unexpectedly");
      clearTimeout(this.connectionTimeoutHandle);
      this._errorAllQueries(error);
      this._ended = true;
      if (!this._ending) {
        if (this._connecting && !this._connectionError) {
          if (this._connectionCallback) {
            this._connectionCallback(error);
          } else {
            this._handleErrorEvent(error);
          }
        } else if (!this._connectionError) {
          this._handleErrorEvent(error);
        }
      }
      process.nextTick(() => {
        this.emit("end");
      });
    });
  }
  connect(callback) {
    if (callback) {
      this._connect(callback);
      return;
    }
    return new this._Promise((resolve, reject) => {
      this._connect((error) => {
        if (error) {
          reject(error);
        } else {
          resolve(this);
        }
      });
    });
  }
  _attachListeners(con) {
    con.on("authenticationCleartextPassword", this._handleAuthCleartextPassword.bind(this));
    con.on("authenticationMD5Password", this._handleAuthMD5Password.bind(this));
    con.on("authenticationSASL", this._handleAuthSASL.bind(this));
    con.on("authenticationSASLContinue", this._handleAuthSASLContinue.bind(this));
    con.on("authenticationSASLFinal", this._handleAuthSASLFinal.bind(this));
    con.on("backendKeyData", this._handleBackendKeyData.bind(this));
    con.on("error", this._handleErrorEvent.bind(this));
    con.on("errorMessage", this._handleErrorMessage.bind(this));
    con.on("readyForQuery", this._handleReadyForQuery.bind(this));
    con.on("notice", this._handleNotice.bind(this));
    con.on("rowDescription", this._handleRowDescription.bind(this));
    con.on("dataRow", this._handleDataRow.bind(this));
    con.on("portalSuspended", this._handlePortalSuspended.bind(this));
    con.on("emptyQuery", this._handleEmptyQuery.bind(this));
    con.on("commandComplete", this._handleCommandComplete.bind(this));
    con.on("parseComplete", this._handleParseComplete.bind(this));
    con.on("copyInResponse", this._handleCopyInResponse.bind(this));
    con.on("copyData", this._handleCopyData.bind(this));
    con.on("notification", this._handleNotification.bind(this));
  }
  _getPassword(cb) {
    const con = this.connection;
    if (typeof this.password === "function") {
      this._Promise.resolve().then(() => this.password(this.connectionParameters)).then((pass) => {
        if (pass !== void 0) {
          if (typeof pass !== "string") {
            con.emit("error", new TypeError("Password must be a string"));
            return;
          }
          this.connectionParameters.password = this.password = pass;
        } else {
          this.connectionParameters.password = this.password = null;
        }
        cb();
      }).catch((err) => {
        con.emit("error", err);
      });
    } else if (this.password !== null) {
      cb();
    } else {
      try {
        const pgPass = requireLib$1();
        pgPass(this.connectionParameters, (pass) => {
          if (void 0 !== pass) {
            pgPassDeprecationNotice();
            this.connectionParameters.password = this.password = pass;
          }
          cb();
        });
      } catch (e) {
        this.emit("error", e);
      }
    }
  }
  _handleAuthCleartextPassword(msg) {
    this._getPassword(() => {
      this.connection.password(this.password);
    });
  }
  _handleAuthMD5Password(msg) {
    this._getPassword(async () => {
      try {
        const hashedPassword = await crypto.postgresMd5PasswordHash(this.user, this.password, msg.salt);
        this.connection.password(hashedPassword);
      } catch (e) {
        this.emit("error", e);
      }
    });
  }
  _handleAuthSASL(msg) {
    this._getPassword(() => {
      try {
        this.saslSession = sasl.startSession(
          msg.mechanisms,
          this.enableChannelBinding && this.connection.stream,
          this.scramMaxIterations
        );
        this.connection.sendSASLInitialResponseMessage(this.saslSession.mechanism, this.saslSession.response);
      } catch (err) {
        this.connection.emit("error", err);
      }
    });
  }
  async _handleAuthSASLContinue(msg) {
    try {
      await sasl.continueSession(
        this.saslSession,
        this.password,
        msg.data,
        this.enableChannelBinding && this.connection.stream
      );
      this.connection.sendSCRAMClientFinalMessage(this.saslSession.response);
    } catch (err) {
      this.connection.emit("error", err);
    }
  }
  _handleAuthSASLFinal(msg) {
    try {
      sasl.finalizeSession(this.saslSession, msg.data);
      this.saslSession = null;
    } catch (err) {
      this.connection.emit("error", err);
    }
  }
  _handleBackendKeyData(msg) {
    this.processID = msg.processID;
    this.secretKey = msg.secretKey;
  }
  _handleReadyForQuery(msg) {
    if (this._connecting) {
      this._connecting = false;
      this._connected = true;
      clearTimeout(this.connectionTimeoutHandle);
      if (this._connectionCallback) {
        this._connectionCallback(null, this);
        this._connectionCallback = null;
      }
      this.emit("connect");
    }
    const activeQuery = this._getActiveQuery();
    this._activeQuery = null;
    this._txStatus = (msg == null ? void 0 : msg.status) ?? null;
    this.readyForQuery = true;
    if (activeQuery) {
      activeQuery.handleReadyForQuery(this.connection);
    }
    this._pulseQueryQueue();
  }
  // if we receive an error event or error message
  // during the connection process we handle it here
  _handleErrorWhileConnecting(err) {
    if (this._connectionError) {
      return;
    }
    this._connectionError = true;
    clearTimeout(this.connectionTimeoutHandle);
    if (this._connectionCallback) {
      return this._connectionCallback(err);
    }
    this.emit("error", err);
  }
  // if we're connected and we receive an error event from the connection
  // this means the socket is dead - do a hard abort of all queries and emit
  // the socket error on the client as well
  _handleErrorEvent(err) {
    if (this._connecting) {
      return this._handleErrorWhileConnecting(err);
    }
    this._queryable = false;
    this._errorAllQueries(err);
    this.emit("error", err);
  }
  // handle error messages from the postgres backend
  _handleErrorMessage(msg) {
    if (this._connecting) {
      return this._handleErrorWhileConnecting(msg);
    }
    const activeQuery = this._getActiveQuery();
    if (!activeQuery) {
      this._handleErrorEvent(msg);
      return;
    }
    this._activeQuery = null;
    activeQuery.handleError(msg, this.connection);
  }
  _handleRowDescription(msg) {
    const activeQuery = this._getActiveQuery();
    if (activeQuery == null) {
      const error = new Error("Received unexpected rowDescription message from backend.");
      this._handleErrorEvent(error);
      return;
    }
    activeQuery.handleRowDescription(msg);
  }
  _handleDataRow(msg) {
    const activeQuery = this._getActiveQuery();
    if (activeQuery == null) {
      const error = new Error("Received unexpected dataRow message from backend.");
      this._handleErrorEvent(error);
      return;
    }
    activeQuery.handleDataRow(msg);
  }
  _handlePortalSuspended(msg) {
    const activeQuery = this._getActiveQuery();
    if (activeQuery == null) {
      const error = new Error("Received unexpected portalSuspended message from backend.");
      this._handleErrorEvent(error);
      return;
    }
    activeQuery.handlePortalSuspended(this.connection);
  }
  _handleEmptyQuery(msg) {
    const activeQuery = this._getActiveQuery();
    if (activeQuery == null) {
      const error = new Error("Received unexpected emptyQuery message from backend.");
      this._handleErrorEvent(error);
      return;
    }
    activeQuery.handleEmptyQuery(this.connection);
  }
  _handleCommandComplete(msg) {
    const activeQuery = this._getActiveQuery();
    if (activeQuery == null) {
      const error = new Error("Received unexpected commandComplete message from backend.");
      this._handleErrorEvent(error);
      return;
    }
    activeQuery.handleCommandComplete(msg, this.connection);
  }
  _handleParseComplete() {
    const activeQuery = this._getActiveQuery();
    if (activeQuery == null) {
      const error = new Error("Received unexpected parseComplete message from backend.");
      this._handleErrorEvent(error);
      return;
    }
    if (activeQuery.name) {
      this.connection.parsedStatements[activeQuery.name] = activeQuery.text;
    }
  }
  _handleCopyInResponse(msg) {
    const activeQuery = this._getActiveQuery();
    if (activeQuery == null) {
      const error = new Error("Received unexpected copyInResponse message from backend.");
      this._handleErrorEvent(error);
      return;
    }
    activeQuery.handleCopyInResponse(this.connection);
  }
  _handleCopyData(msg) {
    const activeQuery = this._getActiveQuery();
    if (activeQuery == null) {
      const error = new Error("Received unexpected copyData message from backend.");
      this._handleErrorEvent(error);
      return;
    }
    activeQuery.handleCopyData(msg, this.connection);
  }
  _handleNotification(msg) {
    this.emit("notification", msg);
  }
  _handleNotice(msg) {
    this.emit("notice", msg);
  }
  getStartupConf() {
    const params = this.connectionParameters;
    const data = {
      user: params.user,
      database: params.database
    };
    const appName = params.application_name || params.fallback_application_name;
    if (appName) {
      data.application_name = appName;
    }
    if (params.replication) {
      data.replication = "" + params.replication;
    }
    if (params.statement_timeout) {
      data.statement_timeout = String(parseInt(params.statement_timeout, 10));
    }
    if (params.lock_timeout) {
      data.lock_timeout = String(parseInt(params.lock_timeout, 10));
    }
    if (params.idle_in_transaction_session_timeout) {
      data.idle_in_transaction_session_timeout = String(parseInt(params.idle_in_transaction_session_timeout, 10));
    }
    if (params.options) {
      data.options = params.options;
    }
    return data;
  }
  cancel(client2, query2) {
    if (client2.activeQuery === query2) {
      const con = this.connection;
      if (this.host && this.host.indexOf("/") === 0) {
        con.connect(this.host + "/.s.PGSQL." + this.port);
      } else {
        con.connect(this.port, this.host);
      }
      con.on("connect", function() {
        con.cancel(client2.processID, client2.secretKey);
      });
    } else if (client2._queryQueue.indexOf(query2) !== -1) {
      client2._queryQueue.splice(client2._queryQueue.indexOf(query2), 1);
    }
  }
  setTypeParser(oid, format, parseFn) {
    return this._types.setTypeParser(oid, format, parseFn);
  }
  getTypeParser(oid, format) {
    return this._types.getTypeParser(oid, format);
  }
  // escapeIdentifier and escapeLiteral moved to utility functions & exported
  // on PG
  // re-exported here for backwards compatibility
  escapeIdentifier(str) {
    return utils.escapeIdentifier(str);
  }
  escapeLiteral(str) {
    return utils.escapeLiteral(str);
  }
  _pulseQueryQueue() {
    if (this.readyForQuery === true) {
      this._activeQuery = this._queryQueue.shift();
      const activeQuery = this._getActiveQuery();
      if (activeQuery) {
        this.readyForQuery = false;
        this.hasExecuted = true;
        const queryError = activeQuery.submit(this.connection);
        if (queryError) {
          process.nextTick(() => {
            activeQuery.handleError(queryError, this.connection);
            this.readyForQuery = true;
            this._pulseQueryQueue();
          });
        }
      } else if (this.hasExecuted) {
        this._activeQuery = null;
        this.emit("drain");
      }
    }
  }
  query(config, values, callback) {
    let query2;
    let result2;
    if (config == null) {
      throw new TypeError("Client was passed a null or undefined query");
    }
    if (typeof config.submit === "function") {
      result2 = query2 = config;
      if (!query2.callback) {
        if (typeof values === "function") {
          query2.callback = values;
        } else if (callback) {
          query2.callback = callback;
        }
      }
    } else {
      query2 = new Query2(config, values, callback);
      if (!query2.callback) {
        result2 = new this._Promise((resolve, reject) => {
          query2.callback = (err, res) => err ? reject(err) : resolve(res);
        }).catch((err) => {
          Error.captureStackTrace(err);
          throw err;
        });
      } else if (typeof query2.callback !== "function") {
        throw new TypeError("callback is not a function");
      }
    }
    const readTimeout = config.query_timeout || this.connectionParameters.query_timeout;
    if (readTimeout) {
      const queryCallback = query2.callback || (() => {
      });
      const readTimeoutTimer = setTimeout(() => {
        const error = new Error("Query read timeout");
        process.nextTick(() => {
          query2.handleError(error, this.connection);
        });
        queryCallback(error);
        query2.callback = () => {
        };
        const index = this._queryQueue.indexOf(query2);
        if (index > -1) {
          this._queryQueue.splice(index, 1);
        }
        this._pulseQueryQueue();
      }, readTimeout);
      query2.callback = (err, res) => {
        clearTimeout(readTimeoutTimer);
        queryCallback(err, res);
      };
    }
    if (this.binary && !query2.binary) {
      query2.binary = true;
    }
    if (query2._result && !query2._result._types) {
      query2._result._types = this._types;
    }
    if (!this._queryable) {
      process.nextTick(() => {
        query2.handleError(new Error("Client has encountered a connection error and is not queryable"), this.connection);
      });
      return result2;
    }
    if (this._ending) {
      process.nextTick(() => {
        query2.handleError(new Error("Client was closed and is not queryable"), this.connection);
      });
      return result2;
    }
    if (this._queryQueue.length > 0) {
      queryQueueLengthDeprecationNotice();
    }
    this._queryQueue.push(query2);
    this._pulseQueryQueue();
    return result2;
  }
  ref() {
    this.connection.ref();
  }
  unref() {
    this.connection.unref();
  }
  getTransactionStatus() {
    return this._txStatus;
  }
  end(cb) {
    this._ending = true;
    if (!this.connection._connecting || this._ended) {
      if (cb) {
        cb();
        return;
      } else {
        return this._Promise.resolve();
      }
    }
    if (this._getActiveQuery() || !this._queryable) {
      this.connection.stream.destroy();
    } else {
      this.connection.end();
    }
    if (cb) {
      this.connection.once("end", cb);
    } else {
      return new this._Promise((resolve) => {
        this.connection.once("end", resolve);
      });
    }
  }
  get queryQueue() {
    queryQueueDeprecationNotice();
    return this._queryQueue;
  }
}
Client.Query = Query2;
var client$1 = Client;
var pgPool;
var hasRequiredPgPool;
function requirePgPool() {
  if (hasRequiredPgPool) return pgPool;
  hasRequiredPgPool = 1;
  const EventEmitter2 = require$$0$3.EventEmitter;
  const NOOP = function() {
  };
  const removeWhere = (list, predicate) => {
    const i = list.findIndex(predicate);
    return i === -1 ? void 0 : list.splice(i, 1)[0];
  };
  class IdleItem {
    constructor(client2, idleListener, timeoutId) {
      this.client = client2;
      this.idleListener = idleListener;
      this.timeoutId = timeoutId;
    }
  }
  class PendingItem {
    constructor(callback) {
      this.callback = callback;
    }
  }
  function throwOnDoubleRelease() {
    throw new Error("Release called on client which has already been released to the pool.");
  }
  function promisify(Promise2, callback) {
    if (callback) {
      return { callback, result: void 0 };
    }
    let rej;
    let res;
    const cb = function(err, client2) {
      err ? rej(err) : res(client2);
    };
    const result2 = new Promise2(function(resolve, reject) {
      res = resolve;
      rej = reject;
    }).catch((err) => {
      Error.captureStackTrace(err);
      throw err;
    });
    return { callback: cb, result: result2 };
  }
  function makeIdleListener(pool2, client2) {
    return function idleListener(err) {
      err.client = client2;
      client2.removeListener("error", idleListener);
      client2.on("error", () => {
        pool2.log("additional client error after disconnection due to error", err);
      });
      pool2._remove(client2);
      pool2.emit("error", err, client2);
    };
  }
  class Pool2 extends EventEmitter2 {
    constructor(options, Client2) {
      super();
      this.options = Object.assign({}, options);
      if (options != null && "password" in options) {
        Object.defineProperty(this.options, "password", {
          configurable: true,
          enumerable: false,
          writable: true,
          value: options.password
        });
      }
      if (options != null && options.ssl && options.ssl.key) {
        Object.defineProperty(this.options.ssl, "key", {
          enumerable: false
        });
      }
      this.options.max = this.options.max || this.options.poolSize || 10;
      this.options.min = this.options.min || 0;
      this.options.maxUses = this.options.maxUses || Infinity;
      this.options.allowExitOnIdle = this.options.allowExitOnIdle || false;
      this.options.maxLifetimeSeconds = this.options.maxLifetimeSeconds || 0;
      this.log = this.options.log || function() {
      };
      this.Client = this.options.Client || Client2 || requireLib().Client;
      this.Promise = this.options.Promise || commonjsGlobal.Promise;
      if (typeof this.options.idleTimeoutMillis === "undefined") {
        this.options.idleTimeoutMillis = 1e4;
      }
      this._clients = [];
      this._idle = [];
      this._expired = /* @__PURE__ */ new WeakSet();
      this._pendingQueue = [];
      this._endCallback = void 0;
      this.ending = false;
      this.ended = false;
    }
    _promiseTry(f) {
      const Promise2 = this.Promise;
      if (typeof Promise2.try === "function") {
        return Promise2.try(f);
      }
      return new Promise2((resolve) => resolve(f()));
    }
    _isFull() {
      return this._clients.length >= this.options.max;
    }
    _isAboveMin() {
      return this._clients.length > this.options.min;
    }
    _pulseQueue() {
      this.log("pulse queue");
      if (this.ended) {
        this.log("pulse queue ended");
        return;
      }
      if (this.ending) {
        this.log("pulse queue on ending");
        if (this._idle.length) {
          this._idle.slice().map((item) => {
            this._remove(item.client);
          });
        }
        if (!this._clients.length) {
          this.ended = true;
          this._endCallback();
        }
        return;
      }
      if (!this._pendingQueue.length) {
        this.log("no queued requests");
        return;
      }
      if (!this._idle.length && this._isFull()) {
        return;
      }
      const pendingItem = this._pendingQueue.shift();
      if (this._idle.length) {
        const idleItem = this._idle.pop();
        clearTimeout(idleItem.timeoutId);
        const client2 = idleItem.client;
        client2.ref && client2.ref();
        const idleListener = idleItem.idleListener;
        return this._acquireClient(client2, pendingItem, idleListener, false);
      }
      if (!this._isFull()) {
        return this.newClient(pendingItem);
      }
      throw new Error("unexpected condition");
    }
    _remove(client2, callback) {
      const removed = removeWhere(this._idle, (item) => item.client === client2);
      if (removed !== void 0) {
        clearTimeout(removed.timeoutId);
      }
      this._clients = this._clients.filter((c) => c !== client2);
      const context = this;
      client2.end(() => {
        context.emit("remove", client2);
        if (typeof callback === "function") {
          callback();
        }
      });
    }
    connect(cb) {
      if (this.ending) {
        const err = new Error("Cannot use a pool after calling end on the pool");
        return cb ? cb(err) : this.Promise.reject(err);
      }
      const response = promisify(this.Promise, cb);
      const result2 = response.result;
      if (this._isFull() || this._idle.length) {
        if (this._idle.length) {
          process.nextTick(() => this._pulseQueue());
        }
        if (!this.options.connectionTimeoutMillis) {
          this._pendingQueue.push(new PendingItem(response.callback));
          return result2;
        }
        const queueCallback = (err, res, done) => {
          clearTimeout(tid);
          response.callback(err, res, done);
        };
        const pendingItem = new PendingItem(queueCallback);
        const tid = setTimeout(() => {
          removeWhere(this._pendingQueue, (i) => i.callback === queueCallback);
          pendingItem.timedOut = true;
          response.callback(new Error("timeout exceeded when trying to connect"));
        }, this.options.connectionTimeoutMillis);
        if (tid.unref) {
          tid.unref();
        }
        this._pendingQueue.push(pendingItem);
        return result2;
      }
      this.newClient(new PendingItem(response.callback));
      return result2;
    }
    newClient(pendingItem) {
      const client2 = new this.Client(this.options);
      this._clients.push(client2);
      const idleListener = makeIdleListener(this, client2);
      this.log("checking client timeout");
      let tid;
      let timeoutHit = false;
      if (this.options.connectionTimeoutMillis) {
        tid = setTimeout(() => {
          if (client2.connection) {
            this.log("ending client due to timeout");
            timeoutHit = true;
            client2.connection.stream.destroy();
          } else if (!client2.isConnected()) {
            this.log("ending client due to timeout");
            timeoutHit = true;
            client2.end();
          }
        }, this.options.connectionTimeoutMillis);
      }
      this.log("connecting new client");
      client2.connect((err) => {
        if (tid) {
          clearTimeout(tid);
        }
        client2.on("error", idleListener);
        if (err) {
          this.log("client failed to connect", err);
          this._clients = this._clients.filter((c) => c !== client2);
          if (timeoutHit) {
            err = new Error("Connection terminated due to connection timeout", { cause: err });
          }
          this._pulseQueue();
          if (!pendingItem.timedOut) {
            pendingItem.callback(err, void 0, NOOP);
          }
        } else {
          this.log("new client connected");
          if (this.options.onConnect) {
            this._promiseTry(() => this.options.onConnect(client2)).then(
              () => {
                this._afterConnect(client2, pendingItem, idleListener);
              },
              (hookErr) => {
                this._clients = this._clients.filter((c) => c !== client2);
                client2.end(() => {
                  this._pulseQueue();
                  if (!pendingItem.timedOut) {
                    pendingItem.callback(hookErr, void 0, NOOP);
                  }
                });
              }
            );
            return;
          }
          return this._afterConnect(client2, pendingItem, idleListener);
        }
      });
    }
    _afterConnect(client2, pendingItem, idleListener) {
      if (this.options.maxLifetimeSeconds !== 0) {
        const maxLifetimeTimeout = setTimeout(() => {
          this.log("ending client due to expired lifetime");
          this._expired.add(client2);
          const idleIndex = this._idle.findIndex((idleItem) => idleItem.client === client2);
          if (idleIndex !== -1) {
            this._acquireClient(
              client2,
              new PendingItem((err, client3, clientRelease) => clientRelease()),
              idleListener,
              false
            );
          }
        }, this.options.maxLifetimeSeconds * 1e3);
        maxLifetimeTimeout.unref();
        client2.once("end", () => clearTimeout(maxLifetimeTimeout));
      }
      return this._acquireClient(client2, pendingItem, idleListener, true);
    }
    // acquire a client for a pending work item
    _acquireClient(client2, pendingItem, idleListener, isNew) {
      if (isNew) {
        this.emit("connect", client2);
      }
      this.emit("acquire", client2);
      client2.release = this._releaseOnce(client2, idleListener);
      client2.removeListener("error", idleListener);
      if (!pendingItem.timedOut) {
        if (isNew && this.options.verify) {
          this.options.verify(client2, (err) => {
            if (err) {
              client2.release(err);
              return pendingItem.callback(err, void 0, NOOP);
            }
            pendingItem.callback(void 0, client2, client2.release);
          });
        } else {
          pendingItem.callback(void 0, client2, client2.release);
        }
      } else {
        if (isNew && this.options.verify) {
          this.options.verify(client2, client2.release);
        } else {
          client2.release();
        }
      }
    }
    // returns a function that wraps _release and throws if called more than once
    _releaseOnce(client2, idleListener) {
      let released = false;
      return (err) => {
        if (released) {
          throwOnDoubleRelease();
        }
        released = true;
        this._release(client2, idleListener, err);
      };
    }
    // release a client back to the poll, include an error
    // to remove it from the pool
    _release(client2, idleListener, err) {
      client2.on("error", idleListener);
      client2._poolUseCount = (client2._poolUseCount || 0) + 1;
      this.emit("release", err, client2);
      if (err || this.ending || !client2._queryable || client2._ending || client2._poolUseCount >= this.options.maxUses) {
        if (client2._poolUseCount >= this.options.maxUses) {
          this.log("remove expended client");
        }
        return this._remove(client2, this._pulseQueue.bind(this));
      }
      const isExpired = this._expired.has(client2);
      if (isExpired) {
        this.log("remove expired client");
        this._expired.delete(client2);
        return this._remove(client2, this._pulseQueue.bind(this));
      }
      let tid;
      if (this.options.idleTimeoutMillis && this._isAboveMin()) {
        tid = setTimeout(() => {
          if (this._isAboveMin()) {
            this.log("remove idle client");
            this._remove(client2, this._pulseQueue.bind(this));
          }
        }, this.options.idleTimeoutMillis);
        if (this.options.allowExitOnIdle) {
          tid.unref();
        }
      }
      if (this.options.allowExitOnIdle) {
        client2.unref();
      }
      this._idle.push(new IdleItem(client2, idleListener, tid));
      this._pulseQueue();
    }
    query(text, values, cb) {
      if (typeof text === "function") {
        const response2 = promisify(this.Promise, text);
        setImmediate(function() {
          return response2.callback(new Error("Passing a function as the first parameter to pool.query is not supported"));
        });
        return response2.result;
      }
      if (typeof values === "function") {
        cb = values;
        values = void 0;
      }
      const response = promisify(this.Promise, cb);
      cb = response.callback;
      this.connect((err, client2) => {
        if (err) {
          return cb(err);
        }
        let clientReleased = false;
        const onError = (err2) => {
          if (clientReleased) {
            return;
          }
          clientReleased = true;
          client2.release(err2);
          cb(err2);
        };
        client2.once("error", onError);
        this.log("dispatching query");
        try {
          client2.query(text, values, (err2, res) => {
            this.log("query dispatched");
            client2.removeListener("error", onError);
            if (clientReleased) {
              return;
            }
            clientReleased = true;
            client2.release(err2);
            if (err2) {
              return cb(err2);
            }
            return cb(void 0, res);
          });
        } catch (err2) {
          client2.release(err2);
          return cb(err2);
        }
      });
      return response.result;
    }
    end(cb) {
      this.log("ending");
      if (this.ending) {
        const err = new Error("Called end on pool more than once");
        return cb ? cb(err) : this.Promise.reject(err);
      }
      this.ending = true;
      const promised = promisify(this.Promise, cb);
      this._endCallback = promised.callback;
      this._pulseQueue();
      return promised.result;
    }
    get waitingCount() {
      return this._pendingQueue.length;
    }
    get idleCount() {
      return this._idle.length;
    }
    get expiredCount() {
      return this._clients.reduce((acc, client2) => acc + (this._expired.has(client2) ? 1 : 0), 0);
    }
    get totalCount() {
      return this._clients.length;
    }
  }
  pgPool = Pool2;
  return pgPool;
}
var client = { exports: {} };
var pgNative = { exports: {} };
var libpq = { exports: {} };
function commonjsRequire(path2) {
  throw new Error('Could not dynamically require "' + path2 + '". Please configure the dynamicRequireTargets or/and ignoreDynamicRequires option of @rollup/plugin-commonjs appropriately for this require call to work.');
}
var bindings = { exports: {} };
var fileUriToPath_1;
var hasRequiredFileUriToPath;
function requireFileUriToPath() {
  if (hasRequiredFileUriToPath) return fileUriToPath_1;
  hasRequiredFileUriToPath = 1;
  var sep = require$$0$6.sep || "/";
  fileUriToPath_1 = fileUriToPath;
  function fileUriToPath(uri) {
    if ("string" != typeof uri || uri.length <= 7 || "file://" != uri.substring(0, 7)) {
      throw new TypeError("must pass in a file:// URI to convert to a file path");
    }
    var rest = decodeURI(uri.substring(7));
    var firstSlash = rest.indexOf("/");
    var host = rest.substring(0, firstSlash);
    var path2 = rest.substring(firstSlash + 1);
    if ("localhost" == host) host = "";
    if (host) {
      host = sep + sep + host;
    }
    path2 = path2.replace(/^(.+)\|/, "$1:");
    if (sep == "\\") {
      path2 = path2.replace(/\//g, "\\");
    }
    if (/^.+\:/.test(path2)) ;
    else {
      path2 = sep + path2;
    }
    return host + path2;
  }
  return fileUriToPath_1;
}
var hasRequiredBindings;
function requireBindings() {
  if (hasRequiredBindings) return bindings.exports;
  hasRequiredBindings = 1;
  (function(module, exports) {
    var fs = require$$0$1, path2 = require$$0$6, fileURLToPath2 = requireFileUriToPath(), join = path2.join, dirname = path2.dirname, exists = fs.accessSync && function(path22) {
      try {
        fs.accessSync(path22);
      } catch (e) {
        return false;
      }
      return true;
    } || fs.existsSync || path2.existsSync, defaults2 = {
      arrow: process.env.NODE_BINDINGS_ARROW || " → ",
      compiled: process.env.NODE_BINDINGS_COMPILED_DIR || "compiled",
      platform: process.platform,
      arch: process.arch,
      nodePreGyp: "node-v" + process.versions.modules + "-" + process.platform + "-" + process.arch,
      version: process.versions.node,
      bindings: "bindings.node",
      try: [
        // node-gyp's linked version in the "build" dir
        ["module_root", "build", "bindings"],
        // node-waf and gyp_addon (a.k.a node-gyp)
        ["module_root", "build", "Debug", "bindings"],
        ["module_root", "build", "Release", "bindings"],
        // Debug files, for development (legacy behavior, remove for node v0.9)
        ["module_root", "out", "Debug", "bindings"],
        ["module_root", "Debug", "bindings"],
        // Release files, but manually compiled (legacy behavior, remove for node v0.9)
        ["module_root", "out", "Release", "bindings"],
        ["module_root", "Release", "bindings"],
        // Legacy from node-waf, node <= 0.4.x
        ["module_root", "build", "default", "bindings"],
        // Production "Release" buildtype binary (meh...)
        ["module_root", "compiled", "version", "platform", "arch", "bindings"],
        // node-qbs builds
        ["module_root", "addon-build", "release", "install-root", "bindings"],
        ["module_root", "addon-build", "debug", "install-root", "bindings"],
        ["module_root", "addon-build", "default", "install-root", "bindings"],
        // node-pre-gyp path ./lib/binding/{node_abi}-{platform}-{arch}
        ["module_root", "lib", "binding", "nodePreGyp", "bindings"]
      ]
    };
    function bindings2(opts) {
      if (typeof opts == "string") {
        opts = { bindings: opts };
      } else if (!opts) {
        opts = {};
      }
      Object.keys(defaults2).map(function(i2) {
        if (!(i2 in opts)) opts[i2] = defaults2[i2];
      });
      if (!opts.module_root) {
        opts.module_root = exports.getRoot(exports.getFileName());
      }
      if (path2.extname(opts.bindings) != ".node") {
        opts.bindings += ".node";
      }
      var requireFunc = typeof __webpack_require__ === "function" ? __non_webpack_require__ : commonjsRequire;
      var tries = [], i = 0, l = opts.try.length, n, b, err;
      for (; i < l; i++) {
        n = join.apply(
          null,
          opts.try[i].map(function(p) {
            return opts[p] || p;
          })
        );
        tries.push(n);
        try {
          b = opts.path ? requireFunc.resolve(n) : requireFunc(n);
          if (!opts.path) {
            b.path = n;
          }
          return b;
        } catch (e) {
          if (e.code !== "MODULE_NOT_FOUND" && e.code !== "QUALIFIED_PATH_RESOLUTION_FAILED" && !/not find/i.test(e.message)) {
            throw e;
          }
        }
      }
      err = new Error(
        "Could not locate the bindings file. Tried:\n" + tries.map(function(a) {
          return opts.arrow + a;
        }).join("\n")
      );
      err.tries = tries;
      throw err;
    }
    module.exports = exports = bindings2;
    exports.getFileName = function getFileName(calling_file) {
      var origPST = Error.prepareStackTrace, origSTL = Error.stackTraceLimit, dummy = {}, fileName;
      Error.stackTraceLimit = 10;
      Error.prepareStackTrace = function(e, st) {
        for (var i = 0, l = st.length; i < l; i++) {
          fileName = st[i].getFileName();
          if (fileName !== __filename) {
            if (calling_file) {
              if (fileName !== calling_file) {
                return;
              }
            } else {
              return;
            }
          }
        }
      };
      Error.captureStackTrace(dummy);
      dummy.stack;
      Error.prepareStackTrace = origPST;
      Error.stackTraceLimit = origSTL;
      var fileSchema = "file://";
      if (fileName.indexOf(fileSchema) === 0) {
        fileName = fileURLToPath2(fileName);
      }
      return fileName;
    };
    exports.getRoot = function getRoot(file) {
      var dir = dirname(file), prev;
      while (true) {
        if (dir === ".") {
          dir = process.cwd();
        }
        if (exists(join(dir, "package.json")) || exists(join(dir, "node_modules"))) {
          return dir;
        }
        if (prev === dir) {
          throw new Error(
            'Could not find module root given file: "' + file + '". Do you have a `package.json` file? '
          );
        }
        prev = dir;
        dir = join(dir, "..");
      }
    };
  })(bindings, bindings.exports);
  return bindings.exports;
}
var hasRequiredLibpq;
function requireLibpq() {
  if (hasRequiredLibpq) return libpq.exports;
  hasRequiredLibpq = 1;
  (function(module) {
    var PQ = module.exports = requireBindings()("addon.node").PQ;
    var assert = require$$1$3;
    if (!module.parent) {
      var path2 = require$$0$6;
      console.log(path2.normalize(__dirname + "/src"));
    }
    var EventEmitter2 = require$$0$3.EventEmitter;
    Object.setPrototypeOf(PQ.prototype, EventEmitter2.prototype);
    PQ.prototype.connectSync = function(paramString) {
      this.connected = true;
      if (!paramString) {
        paramString = "";
      }
      var connected = this.$connectSync(paramString);
      if (!connected) {
        var err = new Error(this.errorMessage());
        this.finish();
        throw err;
      }
    };
    PQ.prototype.connect = function(paramString, cb) {
      this.connected = true;
      if (typeof paramString == "function") {
        cb = paramString;
        paramString = "";
      }
      if (!paramString) {
        paramString = "";
      }
      assert(cb, "Must provide a connection callback");
      if (process.domain) {
        cb = process.domain.bind(cb);
      }
      this.$connect(paramString, cb);
    };
    PQ.prototype.errorMessage = PQ.prototype.$getLastErrorMessage;
    PQ.prototype.socket = PQ.prototype.$socket;
    PQ.prototype.serverVersion = PQ.prototype.$serverVersion;
    PQ.prototype.transactionStatus = function() {
      return this.$transactionStatus();
    };
    PQ.prototype.finish = function() {
      this.connected = false;
      this.$finish();
    };
    PQ.prototype.exec = function(commandText) {
      if (!commandText) {
        commandText = "";
      }
      this.$exec(commandText);
    };
    PQ.prototype.execParams = function(commandText, parameters) {
      if (!commandText) {
        commandText = "";
      }
      if (!parameters) {
        parameters = [];
      }
      assert(Array.isArray(parameters), "Parameters must be an array");
      this.$execParams(commandText, parameters);
    };
    PQ.prototype.prepare = function(statementName, commandText, nParams) {
      assert.equal(arguments.length, 3, "Must supply 3 arguments");
      if (!statementName) {
        statementName = "";
      }
      if (!commandText) {
        commandText = "";
      }
      nParams = Number(nParams) || 0;
      this.$prepare(statementName, commandText, nParams);
    };
    PQ.prototype.execPrepared = function(statementName, parameters) {
      if (!statementName) {
        statementName = "";
      }
      if (!parameters) {
        parameters = [];
      }
      assert(Array.isArray(parameters), "Parameters must be an array");
      this.$execPrepared(statementName, parameters);
    };
    PQ.prototype.describePrepared = function(statementName) {
      if (!statementName) {
        statementName = "";
      }
      this.$describePrepared(statementName);
    };
    PQ.prototype.sendQuery = function(commandText) {
      if (!commandText) {
        commandText = "";
      }
      return this.$sendQuery(commandText);
    };
    PQ.prototype.sendQueryParams = function(commandText, parameters) {
      if (!commandText) {
        commandText = "";
      }
      if (!parameters) {
        parameters = [];
      }
      assert(Array.isArray(parameters), "Parameters must be an array");
      return this.$sendQueryParams(commandText, parameters);
    };
    PQ.prototype.sendPrepare = function(statementName, commandText, nParams) {
      assert.equal(arguments.length, 3, "Must supply 3 arguments");
      if (!statementName) {
        statementName = "";
      }
      if (!commandText) {
        commandText = "";
      }
      nParams = Number(nParams) || 0;
      return this.$sendPrepare(statementName, commandText, nParams);
    };
    PQ.prototype.sendQueryPrepared = function(statementName, parameters) {
      if (!statementName) {
        statementName = "";
      }
      if (!parameters) {
        parameters = [];
      }
      assert(Array.isArray(parameters), "Parameters must be an array");
      return this.$sendQueryPrepared(statementName, parameters);
    };
    PQ.prototype.getResult = PQ.prototype.$getResult;
    PQ.prototype.resultStatus = PQ.prototype.$resultStatus;
    PQ.prototype.resultErrorMessage = PQ.prototype.$resultErrorMessage;
    PQ.prototype.resultErrorFields = PQ.prototype.$resultErrorFields;
    PQ.prototype.clear = PQ.prototype.$clear;
    PQ.prototype.ntuples = PQ.prototype.$ntuples;
    PQ.prototype.nfields = PQ.prototype.$nfields;
    PQ.prototype.fname = PQ.prototype.$fname;
    PQ.prototype.ftable = PQ.prototype.$ftable;
    PQ.prototype.ftablecol = PQ.prototype.$ftablecol;
    PQ.prototype.ftype = PQ.prototype.$ftype;
    PQ.prototype.getvalue = PQ.prototype.$getvalue;
    PQ.prototype.getisnull = PQ.prototype.$getisnull;
    PQ.prototype.nparams = PQ.prototype.$nparams;
    PQ.prototype.paramtype = PQ.prototype.$paramtype;
    PQ.prototype.cmdStatus = PQ.prototype.$cmdStatus;
    PQ.prototype.cmdTuples = PQ.prototype.$cmdTuples;
    PQ.prototype.startReader = function() {
      assert(this.connected, "Must be connected to start reader");
      this.$startRead();
    };
    PQ.prototype.stopReader = PQ.prototype.$stopRead;
    PQ.prototype.writable = function(cb) {
      assert(this.connected, "Must be connected to start writer");
      this.$startWrite();
      return this.once("writable", cb);
    };
    PQ.prototype.consumeInput = PQ.prototype.$consumeInput;
    PQ.prototype.isBusy = PQ.prototype.$isBusy;
    PQ.prototype.setNonBlocking = function(truthy) {
      return this.$setNonBlocking(truthy ? 1 : 0);
    };
    PQ.prototype.isNonBlocking = PQ.prototype.$isNonBlocking;
    PQ.prototype.flush = PQ.prototype.$flush;
    PQ.prototype.escapeLiteral = function(input) {
      if (!input) return input;
      return this.$escapeLiteral(input);
    };
    PQ.prototype.escapeIdentifier = function(input) {
      if (!input) return input;
      return this.$escapeIdentifier(input);
    };
    PQ.prototype.notifies = PQ.prototype.$notifies;
    PQ.prototype.putCopyData = function(buffer) {
      assert(buffer instanceof Buffer);
      return this.$putCopyData(buffer);
    };
    PQ.prototype.putCopyEnd = function(errorMessage) {
      if (errorMessage) {
        return this.$putCopyEnd(errorMessage);
      }
      return this.$putCopyEnd();
    };
    PQ.prototype.getCopyData = function(async) {
      return this.$getCopyData(!!async);
    };
    PQ.prototype.cancel = PQ.prototype.$cancel;
    PQ.prototype.enterPipelineMode = function() {
      if (typeof this.$enterPipelineMode !== "function") {
        throw new Error("Pipeline mode is not supported. Requires PostgreSQL 14+ client libraries.");
      }
      return this.$enterPipelineMode();
    };
    PQ.prototype.exitPipelineMode = function() {
      if (typeof this.$exitPipelineMode !== "function") {
        throw new Error("Pipeline mode is not supported. Requires PostgreSQL 14+ client libraries.");
      }
      return this.$exitPipelineMode();
    };
    PQ.prototype.pipelineStatus = function() {
      if (typeof this.$pipelineStatus !== "function") {
        throw new Error("Pipeline mode is not supported. Requires PostgreSQL 14+ client libraries.");
      }
      return this.$pipelineStatus();
    };
    PQ.prototype.pipelineSync = function() {
      if (typeof this.$pipelineSync !== "function") {
        throw new Error("Pipeline mode is not supported. Requires PostgreSQL 14+ client libraries.");
      }
      return this.$pipelineSync();
    };
    PQ.prototype.sendFlushRequest = function() {
      if (typeof this.$sendFlushRequest !== "function") {
        throw new Error("Pipeline mode is not supported. Requires PostgreSQL 14+ client libraries.");
      }
      return this.$sendFlushRequest();
    };
    PQ.prototype.pipelineModeSupported = function() {
      return typeof this.$enterPipelineMode === "function";
    };
    PQ.PIPELINE_OFF = 0;
    PQ.PIPELINE_ON = 1;
    PQ.PIPELINE_ABORTED = 2;
  })(libpq);
  return libpq.exports;
}
var buildResult_1;
var hasRequiredBuildResult;
function requireBuildResult() {
  if (hasRequiredBuildResult) return buildResult_1;
  hasRequiredBuildResult = 1;
  class Result3 {
    constructor(types2, arrayMode) {
      this._types = types2;
      this._arrayMode = arrayMode;
      this.command = void 0;
      this.rowCount = void 0;
      this.fields = [];
      this.rows = [];
      this._prebuiltEmptyResultObject = null;
      this._parsers = [];
    }
    consumeCommand(pq) {
      this.command = pq.cmdStatus().split(" ")[0];
      this.rowCount = parseInt(pq.cmdTuples(), 10);
    }
    consumeFields(pq) {
      const nfields = pq.nfields();
      this.fields = new Array(nfields);
      const row = {};
      this._parsers = new Array(nfields);
      for (let x = 0; x < nfields; x++) {
        const name = pq.fname(x);
        row[name] = null;
        const typeId = pq.ftype(x);
        this.fields[x] = {
          name,
          dataTypeID: typeId
        };
        this._parsers[x] = this._types.getTypeParser(typeId);
      }
      this._prebuiltEmptyResultObject = { ...row };
    }
    consumeRows(pq) {
      const tupleCount = pq.ntuples();
      this.rows = new Array(tupleCount);
      for (let i = 0; i < tupleCount; i++) {
        this.rows[i] = this._arrayMode ? this.consumeRowAsArray(pq, i) : this.consumeRowAsObject(pq, i);
      }
    }
    consumeRowAsObject(pq, rowIndex) {
      const row = { ...this._prebuiltEmptyResultObject };
      for (let j = 0; j < this.fields.length; j++) {
        row[this.fields[j].name] = this.readValue(pq, rowIndex, j);
      }
      return row;
    }
    consumeRowAsArray(pq, rowIndex) {
      const row = new Array(this.fields.length);
      for (let j = 0; j < this.fields.length; j++) {
        row[j] = this.readValue(pq, rowIndex, j);
      }
      return row;
    }
    readValue(pq, rowIndex, colIndex) {
      const rawValue = pq.getvalue(rowIndex, colIndex);
      if (rawValue === "" && pq.getisnull(rowIndex, colIndex)) {
        return null;
      }
      return this._parsers[colIndex](rawValue);
    }
  }
  function buildResult(pq, types2, arrayMode) {
    const result2 = new Result3(types2, arrayMode);
    result2.consumeCommand(pq);
    result2.consumeFields(pq);
    result2.consumeRows(pq);
    return result2;
  }
  buildResult_1 = buildResult;
  return buildResult_1;
}
var copyStream = { exports: {} };
var hasRequiredCopyStream;
function requireCopyStream() {
  if (hasRequiredCopyStream) return copyStream.exports;
  hasRequiredCopyStream = 1;
  const Duplex = require$$0$5.Duplex;
  const Writable = require$$0$5.Writable;
  const util = require$$2;
  const CopyStream = copyStream.exports = function(pq, options) {
    Duplex.call(this, options);
    this.pq = pq;
    this._reading = false;
  };
  util.inherits(CopyStream, Duplex);
  CopyStream.prototype._write = function(chunk, encoding, cb) {
    const result2 = this.pq.putCopyData(chunk);
    if (result2 === 1) return cb();
    if (result2 === -1) return cb(new Error(this.pq.errorMessage()));
    const self2 = this;
    this.pq.writable(function() {
      self2._write(chunk, encoding, cb);
    });
  };
  CopyStream.prototype.end = function() {
    const args = Array.prototype.slice.call(arguments, 0);
    const self2 = this;
    const callback = args.pop();
    if (args.length) {
      this.write(args[0]);
    }
    const result2 = this.pq.putCopyEnd();
    if (result2 === 1) {
      return consumeResults(this.pq, function(err, res) {
        Writable.prototype.end.call(self2);
        if (callback) {
          callback(err);
        }
      });
    }
    if (result2 === -1) {
      const err = new Error(this.pq.errorMessage());
      return this.emit("error", err);
    }
    return this.pq.writable(function() {
      return self2.end.apply(self2, callback);
    });
  };
  CopyStream.prototype._consumeBuffer = function(cb) {
    const result2 = this.pq.getCopyData(true);
    if (result2 instanceof Buffer) {
      return setImmediate(function() {
        cb(null, result2);
      });
    }
    if (result2 === -1) {
      return cb(null, null);
    }
    if (result2 === 0) {
      const self2 = this;
      this.pq.once("readable", function() {
        self2.pq.stopReader();
        self2.pq.consumeInput();
        self2._consumeBuffer(cb);
      });
      return this.pq.startReader();
    }
    cb(new Error("Unrecognized read status: " + result2));
  };
  CopyStream.prototype._read = function(size) {
    if (this._reading) return;
    this._reading = true;
    const self2 = this;
    this._consumeBuffer(function(err, buffer) {
      self2._reading = false;
      if (err) {
        return self2.emit("error", err);
      }
      if (buffer === false) {
        return;
      }
      self2.push(buffer);
    });
  };
  const consumeResults = function(pq, cb) {
    const cleanup = function() {
      pq.removeListener("readable", onReadable);
      pq.stopReader();
    };
    const readError = function(message) {
      cleanup();
      return cb(new Error(message || pq.errorMessage()));
    };
    const onReadable = function() {
      if (!pq.consumeInput()) {
        return readError();
      }
      if (pq.isBusy()) {
        return;
      }
      pq.getResult();
      if (pq.getResult() && pq.resultStatus() !== "PGRES_COPY_OUT") {
        return readError("Only one result at a time is accepted");
      }
      if (pq.resultStatus() === "PGRES_FATAL_ERROR") {
        return readError();
      }
      cleanup();
      return cb(null);
    };
    pq.on("readable", onReadable);
    pq.startReader();
  };
  return copyStream.exports;
}
const version = "3.8.0";
const require$$7 = {
  version
};
var hasRequiredPgNative;
function requirePgNative() {
  if (hasRequiredPgNative) return pgNative.exports;
  hasRequiredPgNative = 1;
  const Libpq = requireLibpq();
  const EventEmitter2 = require$$0$3.EventEmitter;
  const util = require$$2;
  const assert = require$$1$3;
  const types2 = pgTypes;
  const buildResult = requireBuildResult();
  const CopyStream = requireCopyStream();
  const statusMap = { 0: "I", 2: "T", 3: "E" };
  const Client2 = pgNative.exports = function(config) {
    if (!(this instanceof Client2)) {
      return new Client2(config);
    }
    config = config || {};
    EventEmitter2.call(this);
    this.pq = new Libpq();
    this._reading = false;
    this._read = this._read.bind(this);
    this._types = config.types || types2;
    this.arrayMode = config.arrayMode || false;
    this._resultCount = 0;
    this._rows = void 0;
    this._results = void 0;
    this.on("newListener", (event) => {
      if (event !== "notification") return;
      this._startReading();
    });
    this.on("result", this._onResult.bind(this));
    this.on("readyForQuery", this._onReadyForQuery.bind(this));
  };
  util.inherits(Client2, EventEmitter2);
  Client2.prototype.connect = function(params, cb) {
    this.pq.connect(params, cb);
  };
  Client2.prototype.connectSync = function(params) {
    this.pq.connectSync(params);
  };
  Client2.prototype.query = function(text, values, cb) {
    let queryFn;
    if (typeof values === "function") {
      cb = values;
    }
    if (Array.isArray(values)) {
      queryFn = () => {
        return this.pq.sendQueryParams(text, values);
      };
    } else {
      queryFn = () => {
        return this.pq.sendQuery(text);
      };
    }
    this._dispatchQuery(this.pq, queryFn, (err) => {
      if (err) return cb(err);
      this._awaitResult(cb);
    });
  };
  Client2.prototype.prepare = function(statementName, text, nParams, cb) {
    const self2 = this;
    const fn = function() {
      return self2.pq.sendPrepare(statementName, text, nParams);
    };
    self2._dispatchQuery(self2.pq, fn, function(err) {
      if (err) return cb(err);
      self2._awaitResult(cb);
    });
  };
  Client2.prototype.execute = function(statementName, parameters, cb) {
    const self2 = this;
    const fn = function() {
      return self2.pq.sendQueryPrepared(statementName, parameters);
    };
    self2._dispatchQuery(self2.pq, fn, function(err, rows) {
      if (err) return cb(err);
      self2._awaitResult(cb);
    });
  };
  Client2.prototype.getCopyStream = function() {
    this.pq.setNonBlocking(true);
    this._stopReading();
    return new CopyStream(this.pq);
  };
  Client2.prototype.cancel = function(cb) {
    assert(cb, "Callback is required");
    const result2 = this.pq.cancel();
    return setImmediate(function() {
      cb(result2 === true ? void 0 : new Error(result2));
    });
  };
  Client2.prototype.querySync = function(text, values) {
    if (values) {
      this.pq.execParams(text, values);
    } else {
      this.pq.exec(text);
    }
    throwIfError(this.pq);
    const result2 = buildResult(this.pq, this._types, this.arrayMode);
    return result2.rows;
  };
  Client2.prototype.prepareSync = function(statementName, text, nParams) {
    this.pq.prepare(statementName, text, nParams);
    throwIfError(this.pq);
  };
  Client2.prototype.executeSync = function(statementName, parameters) {
    this.pq.execPrepared(statementName, parameters);
    throwIfError(this.pq);
    return buildResult(this.pq, this._types, this.arrayMode).rows;
  };
  Client2.prototype.escapeLiteral = function(value) {
    return this.pq.escapeLiteral(value);
  };
  Client2.prototype.escapeIdentifier = function(value) {
    return this.pq.escapeIdentifier(value);
  };
  Client2.prototype.getTransactionStatus = function() {
    return statusMap[this.pq.transactionStatus()] ?? null;
  };
  pgNative.exports.version = require$$7.version;
  Client2.prototype.end = function(cb) {
    this._stopReading();
    this.pq.finish();
    if (cb) setImmediate(cb);
  };
  Client2.prototype._readError = function(message) {
    const err = new Error(message || this.pq.errorMessage());
    this.emit("error", err);
  };
  Client2.prototype._stopReading = function() {
    if (!this._reading) return;
    this._reading = false;
    this.pq.stopReader();
    this.pq.removeListener("readable", this._read);
  };
  Client2.prototype._consumeQueryResults = function(pq) {
    return buildResult(pq, this._types, this.arrayMode);
  };
  Client2.prototype._emitResult = function(pq) {
    const status = pq.resultStatus();
    switch (status) {
      case "PGRES_FATAL_ERROR":
        this._queryError = new Error(this.pq.resultErrorMessage());
        break;
      case "PGRES_TUPLES_OK":
      case "PGRES_COMMAND_OK":
      case "PGRES_EMPTY_QUERY":
        {
          const result2 = this._consumeQueryResults(this.pq);
          this.emit("result", result2);
        }
        break;
      case "PGRES_COPY_OUT":
      case "PGRES_COPY_BOTH": {
        break;
      }
      default:
        this._readError("unrecognized command status: " + status);
        break;
    }
    return status;
  };
  Client2.prototype._read = function() {
    const pq = this.pq;
    if (!pq.consumeInput()) {
      return this._readError();
    }
    if (pq.isBusy()) {
      return;
    }
    while (pq.getResult()) {
      const resultStatus = this._emitResult(this.pq);
      if (resultStatus === "PGRES_COPY_BOTH" || resultStatus === "PGRES_COPY_OUT") {
        break;
      }
      if (pq.isBusy()) {
        return;
      }
    }
    this.emit("readyForQuery");
    let notice = this.pq.notifies();
    while (notice) {
      this.emit("notification", notice);
      notice = this.pq.notifies();
    }
  };
  Client2.prototype._startReading = function() {
    if (this._reading) return;
    this._reading = true;
    this.pq.on("readable", this._read);
    this.pq.startReader();
  };
  const throwIfError = function(pq) {
    const err = pq.resultErrorMessage() || pq.errorMessage();
    if (err) {
      throw new Error(err);
    }
  };
  Client2.prototype._awaitResult = function(cb) {
    this._queryCallback = cb;
    return this._startReading();
  };
  Client2.prototype._waitForDrain = function(pq, cb) {
    const res = pq.flush();
    if (res === 0) return cb();
    if (res === -1) return cb(pq.errorMessage());
    const self2 = this;
    return pq.writable(function() {
      self2._waitForDrain(pq, cb);
    });
  };
  Client2.prototype._dispatchQuery = function(pq, fn, cb) {
    this._stopReading();
    const success = pq.setNonBlocking(true);
    if (!success) return cb(new Error("Unable to set non-blocking to true"));
    const sent = fn();
    if (!sent) return cb(new Error(pq.errorMessage() || "Something went wrong dispatching the query"));
    this._waitForDrain(pq, cb);
  };
  Client2.prototype._onResult = function(result2) {
    if (this._resultCount === 0) {
      this._results = result2;
      this._rows = result2.rows;
    } else if (this._resultCount === 1) {
      this._results = [this._results, result2];
      this._rows = [this._rows, result2.rows];
    } else {
      this._results.push(result2);
      this._rows.push(result2.rows);
    }
    this._resultCount++;
  };
  Client2.prototype._onReadyForQuery = function() {
    const cb = this._queryCallback;
    this._queryCallback = void 0;
    const err = this._queryError;
    this._queryError = void 0;
    const rows = this._rows;
    this._rows = void 0;
    const results = this._results;
    this._results = void 0;
    this._resultCount = 0;
    if (cb) {
      cb(err, rows || [], results);
    }
  };
  return pgNative.exports;
}
var query = { exports: {} };
var hasRequiredQuery;
function requireQuery() {
  if (hasRequiredQuery) return query.exports;
  hasRequiredQuery = 1;
  const EventEmitter2 = require$$0$3.EventEmitter;
  const util = require$$2;
  const utils2 = utils$3;
  const NativeQuery = query.exports = function(config, values, callback) {
    EventEmitter2.call(this);
    config = utils2.normalizeQueryConfig(config, values, callback);
    this.text = config.text;
    this.values = config.values;
    this.name = config.name;
    this.queryMode = config.queryMode;
    this.callback = config.callback;
    this.state = "new";
    this._arrayMode = config.rowMode === "array";
    this._emitRowEvents = false;
    this.on(
      "newListener",
      (function(event) {
        if (event === "row") this._emitRowEvents = true;
      }).bind(this)
    );
  };
  util.inherits(NativeQuery, EventEmitter2);
  const errorFieldMap = {
    sqlState: "code",
    statementPosition: "position",
    messagePrimary: "message",
    context: "where",
    schemaName: "schema",
    tableName: "table",
    columnName: "column",
    dataTypeName: "dataType",
    constraintName: "constraint",
    sourceFile: "file",
    sourceLine: "line",
    sourceFunction: "routine"
  };
  NativeQuery.prototype.handleError = function(err) {
    const fields = this.native.pq.resultErrorFields();
    if (fields) {
      for (const key in fields) {
        const normalizedFieldName = errorFieldMap[key] || key;
        err[normalizedFieldName] = fields[key];
      }
    }
    if (this.callback) {
      this.callback(err);
    } else {
      this.emit("error", err);
    }
    this.state = "error";
  };
  NativeQuery.prototype.then = function(onSuccess, onFailure) {
    return this._getPromise().then(onSuccess, onFailure);
  };
  NativeQuery.prototype.catch = function(callback) {
    return this._getPromise().catch(callback);
  };
  NativeQuery.prototype._getPromise = function() {
    if (this._promise) return this._promise;
    this._promise = new Promise(
      (function(resolve, reject) {
        this._once("end", resolve);
        this._once("error", reject);
      }).bind(this)
    );
    return this._promise;
  };
  NativeQuery.prototype.submit = function(client2) {
    this.state = "running";
    const self2 = this;
    this.native = client2.native;
    client2.native.arrayMode = this._arrayMode;
    let after = function(err, rows, results) {
      client2.native.arrayMode = false;
      setImmediate(function() {
        self2.emit("_done");
      });
      if (err) {
        return self2.handleError(err);
      }
      if (self2._emitRowEvents) {
        if (results.length > 1) {
          rows.forEach((rowOfRows, i) => {
            rowOfRows.forEach((row) => {
              self2.emit("row", row, results[i]);
            });
          });
        } else {
          rows.forEach(function(row) {
            self2.emit("row", row, results);
          });
        }
      }
      self2.state = "end";
      self2.emit("end", results);
      if (self2.callback) {
        self2.callback(null, results);
      }
    };
    if (process.domain) {
      after = process.domain.bind(after);
    }
    if (this.name) {
      if (this.name.length > 63) {
        console.error("Warning! Postgres only supports 63 characters for query names.");
        console.error("You supplied %s (%s)", this.name, this.name.length);
        console.error("This can cause conflicts and silent errors executing queries");
      }
      const values = (this.values || []).map(utils2.prepareValue);
      if (client2.namedQueries[this.name]) {
        if (this.text && client2.namedQueries[this.name] !== this.text) {
          const err = new Error(`Prepared statements must be unique - '${this.name}' was used for a different statement`);
          return after(err);
        }
        return client2.native.execute(this.name, values, after);
      }
      return client2.native.prepare(this.name, this.text, values.length, function(err) {
        if (err) return after(err);
        client2.namedQueries[self2.name] = self2.text;
        return self2.native.execute(self2.name, values, after);
      });
    } else if (this.values) {
      if (!Array.isArray(this.values)) {
        const err = new Error("Query values must be an array");
        return after(err);
      }
      const vals = this.values.map(utils2.prepareValue);
      client2.native.query(this.text, vals, after);
    } else if (this.queryMode === "extended") {
      client2.native.query(this.text, [], after);
    } else {
      client2.native.query(this.text, after);
    }
  };
  return query.exports;
}
var hasRequiredClient;
function requireClient() {
  if (hasRequiredClient) return client.exports;
  hasRequiredClient = 1;
  const nodeUtils2 = require$$2;
  var Native;
  try {
    Native = requirePgNative();
  } catch (e) {
    throw e;
  }
  const TypeOverrides2 = typeOverrides;
  const EventEmitter2 = require$$0$3.EventEmitter;
  const util = require$$2;
  const ConnectionParameters3 = connectionParameters;
  const NativeQuery = requireQuery();
  const queryQueueLengthDeprecationNotice2 = nodeUtils2.deprecate(
    () => {
    },
    "Calling client.query() when the client is already executing a query is deprecated and will be removed in pg@9.0. Use async/await or an external async flow control mechanism instead."
  );
  const Client2 = client.exports = function(config) {
    EventEmitter2.call(this);
    config = config || {};
    this._Promise = config.Promise || commonjsGlobal.Promise;
    this._types = new TypeOverrides2(config.types);
    this.native = new Native({
      types: this._types
    });
    this._queryQueue = [];
    this._ending = false;
    this._connecting = false;
    this._connected = false;
    this._queryable = true;
    const cp = this.connectionParameters = new ConnectionParameters3(config);
    if (config.nativeConnectionString) cp.nativeConnectionString = config.nativeConnectionString;
    this.user = cp.user;
    Object.defineProperty(this, "password", {
      configurable: true,
      enumerable: false,
      writable: true,
      value: cp.password
    });
    this.database = cp.database;
    this.host = cp.host;
    this.port = cp.port;
    this.namedQueries = {};
  };
  Client2.Query = NativeQuery;
  util.inherits(Client2, EventEmitter2);
  Client2.prototype._errorAllQueries = function(err) {
    const enqueueError = (query2) => {
      process.nextTick(() => {
        query2.native = this.native;
        query2.handleError(err);
      });
    };
    if (this._hasActiveQuery()) {
      enqueueError(this._activeQuery);
      this._activeQuery = null;
    }
    this._queryQueue.forEach(enqueueError);
    this._queryQueue.length = 0;
  };
  Client2.prototype._connect = function(cb) {
    const self2 = this;
    if (this._connecting) {
      process.nextTick(() => cb(new Error("Client has already been connected. You cannot reuse a client.")));
      return;
    }
    this._connecting = true;
    this.connectionParameters.getLibpqConnectionString(function(err, conString) {
      if (self2.connectionParameters.nativeConnectionString) conString = self2.connectionParameters.nativeConnectionString;
      if (err) return cb(err);
      self2.native.connect(conString, function(err2) {
        if (err2) {
          self2.native.end();
          return cb(err2);
        }
        self2._connected = true;
        self2.native.on("error", function(err3) {
          self2._queryable = false;
          self2._errorAllQueries(err3);
          self2.emit("error", err3);
        });
        self2.native.on("notification", function(msg) {
          self2.emit("notification", {
            channel: msg.relname,
            payload: msg.extra
          });
        });
        self2.emit("connect");
        self2._pulseQueryQueue(true);
        cb(null, this);
      });
    });
  };
  Client2.prototype.connect = function(callback) {
    if (callback) {
      this._connect(callback);
      return;
    }
    return new this._Promise((resolve, reject) => {
      this._connect((error) => {
        if (error) {
          reject(error);
        } else {
          resolve(this);
        }
      });
    });
  };
  Client2.prototype.query = function(config, values, callback) {
    let query2;
    let result2;
    let readTimeout;
    let readTimeoutTimer;
    let queryCallback;
    if (config === null || config === void 0) {
      throw new TypeError("Client was passed a null or undefined query");
    } else if (typeof config.submit === "function") {
      readTimeout = config.query_timeout || this.connectionParameters.query_timeout;
      result2 = query2 = config;
      if (typeof values === "function") {
        config.callback = values;
      }
    } else {
      readTimeout = config.query_timeout || this.connectionParameters.query_timeout;
      query2 = new NativeQuery(config, values, callback);
      if (!query2.callback) {
        let resolveOut, rejectOut;
        result2 = new this._Promise((resolve, reject) => {
          resolveOut = resolve;
          rejectOut = reject;
        }).catch((err) => {
          Error.captureStackTrace(err);
          throw err;
        });
        query2.callback = (err, res) => err ? rejectOut(err) : resolveOut(res);
      }
    }
    if (readTimeout) {
      queryCallback = query2.callback || (() => {
      });
      readTimeoutTimer = setTimeout(() => {
        const error = new Error("Query read timeout");
        process.nextTick(() => {
          query2.handleError(error, this.connection);
        });
        queryCallback(error);
        query2.callback = () => {
        };
        const index = this._queryQueue.indexOf(query2);
        if (index > -1) {
          this._queryQueue.splice(index, 1);
        }
        this._pulseQueryQueue();
      }, readTimeout);
      query2.callback = (err, res) => {
        clearTimeout(readTimeoutTimer);
        queryCallback(err, res);
      };
    }
    if (!this._queryable) {
      query2.native = this.native;
      process.nextTick(() => {
        query2.handleError(new Error("Client has encountered a connection error and is not queryable"));
      });
      return result2;
    }
    if (this._ending) {
      query2.native = this.native;
      process.nextTick(() => {
        query2.handleError(new Error("Client was closed and is not queryable"));
      });
      return result2;
    }
    if (this._queryQueue.length > 0) {
      queryQueueLengthDeprecationNotice2();
    }
    this._queryQueue.push(query2);
    this._pulseQueryQueue();
    return result2;
  };
  Client2.prototype.end = function(cb) {
    const self2 = this;
    this._ending = true;
    if (this._connecting && !this._connected) {
      this.once("connect", () => {
        this.end(() => {
        });
      });
    }
    let result2;
    if (!cb) {
      result2 = new this._Promise(function(resolve, reject) {
        cb = (err) => err ? reject(err) : resolve();
      });
    }
    this.native.end(function() {
      self2._connected = false;
      self2._errorAllQueries(new Error("Connection terminated"));
      process.nextTick(() => {
        self2.emit("end");
        if (cb) cb();
      });
    });
    return result2;
  };
  Client2.prototype._hasActiveQuery = function() {
    return this._activeQuery && this._activeQuery.state !== "error" && this._activeQuery.state !== "end";
  };
  Client2.prototype._pulseQueryQueue = function(initialConnection) {
    if (!this._connected) {
      return;
    }
    if (this._hasActiveQuery()) {
      return;
    }
    const query2 = this._queryQueue.shift();
    if (!query2) {
      if (!initialConnection) {
        this.emit("drain");
      }
      return;
    }
    this._activeQuery = query2;
    query2.submit(this);
    const self2 = this;
    query2.once("_done", function() {
      self2._pulseQueryQueue();
    });
  };
  Client2.prototype.cancel = function(query2) {
    if (this._activeQuery === query2) {
      this.native.cancel(function() {
      });
    } else if (this._queryQueue.indexOf(query2) !== -1) {
      this._queryQueue.splice(this._queryQueue.indexOf(query2), 1);
    }
  };
  Client2.prototype.ref = function() {
  };
  Client2.prototype.unref = function() {
  };
  Client2.prototype.setTypeParser = function(oid, format, parseFn) {
    return this._types.setTypeParser(oid, format, parseFn);
  };
  Client2.prototype.getTypeParser = function(oid, format) {
    return this._types.getTypeParser(oid, format);
  };
  Client2.prototype.isConnected = function() {
    return this._connected;
  };
  Client2.prototype.getTransactionStatus = function() {
    return this.native.getTransactionStatus();
  };
  return client.exports;
}
var native;
var hasRequiredNative;
function requireNative() {
  if (hasRequiredNative) return native;
  hasRequiredNative = 1;
  native = requireClient();
  return native;
}
var hasRequiredLib;
function requireLib() {
  if (hasRequiredLib) return lib$1.exports;
  hasRequiredLib = 1;
  (function(module) {
    const Client2 = client$1;
    const defaults2 = defaultsExports;
    const Connection3 = connection;
    const Result3 = result;
    const utils2 = utils$3;
    const Pool2 = requirePgPool();
    const TypeOverrides2 = typeOverrides;
    const { DatabaseError: DatabaseError2 } = dist;
    const { escapeIdentifier: escapeIdentifier2, escapeLiteral: escapeLiteral2 } = utils$3;
    const poolFactory = (Client22) => {
      return class BoundPool extends Pool2 {
        constructor(options) {
          super(options, Client22);
        }
      };
    };
    const PG = function(clientConstructor2) {
      this.defaults = defaults2;
      this.Client = clientConstructor2;
      this.Query = this.Client.Query;
      this.Pool = poolFactory(this.Client);
      this._pools = [];
      this.Connection = Connection3;
      this.types = pgTypes;
      this.DatabaseError = DatabaseError2;
      this.TypeOverrides = TypeOverrides2;
      this.escapeIdentifier = escapeIdentifier2;
      this.escapeLiteral = escapeLiteral2;
      this.Result = Result3;
      this.utils = utils2;
    };
    let clientConstructor = Client2;
    let forceNative = false;
    try {
      forceNative = !!process.env.NODE_PG_FORCE_NATIVE;
    } catch {
    }
    if (forceNative) {
      clientConstructor = requireNative();
    }
    module.exports = new PG(clientConstructor);
    Object.defineProperty(module.exports, "native", {
      configurable: true,
      enumerable: false,
      get() {
        let native2 = null;
        try {
          native2 = new PG(requireNative());
        } catch (err) {
          if (err.code !== "MODULE_NOT_FOUND") {
            throw err;
          }
        }
        Object.defineProperty(module.exports, "native", {
          value: native2
        });
        return native2;
      }
    });
  })(lib$1);
  return lib$1.exports;
}
var libExports = requireLib();
const pg = /* @__PURE__ */ getDefaultExportFromCjs(libExports);
pg.Client;
pg.Pool;
pg.Connection;
pg.types;
pg.Query;
pg.DatabaseError;
pg.escapeIdentifier;
pg.escapeLiteral;
pg.Result;
pg.TypeOverrides;
pg.defaults;
const { Pool } = pg;
const __dirname$1 = path.dirname(fileURLToPath(import.meta.url));
process.env.APP_ROOT = path.join(__dirname$1, "..");
const VITE_DEV_SERVER_URL = process.env["VITE_DEV_SERVER_URL"];
const MAIN_DIST = path.join(process.env.APP_ROOT, "dist-electron");
const RENDERER_DIST = path.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, "public") : RENDERER_DIST;
const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "TEST",
  password: "010902",
  port: 5432
});
let win;
function createWindow() {
  win = new BrowserWindow({
    webPreferences: {
      preload: path.join(__dirname$1, "preload.mjs")
    }
  });
  win.webContents.on("did-finish-load", () => {
    win == null ? void 0 : win.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString());
  });
  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(RENDERER_DIST, "index.html"));
  }
}
ipcMain.handle("add-todo", async (_event, todoData) => {
  const todo = todoData;
  if (!todo || todo.trim() == "") {
    return { success: false, error: "Please insert your note" };
  }
  try {
    const res = await pool.query(
      "INSERT INTO checkin (todo) VALUES ($1) RETURNING *",
      [todo]
    );
    return { success: true, data: res.rows[0] };
  } catch (err) {
    return { success: false, error: err.message };
  }
});
ipcMain.handle("get-todo", async () => {
  try {
    const res = await pool.query(
      "SELECT * FROM checkin ORDER BY created_at DESC"
    );
    return res.rows;
  } catch (err) {
    return { success: false, error: err.message };
  }
});
ipcMain.handle("delete-todo", async (_event, id) => {
  try {
    const res = await pool.query(
      "DELETE FROM checkin WHERE id = $1 RETURNING *",
      [id]
    );
    return { success: true, data: res.rows[0] };
  } catch (err) {
    return { success: false, error: err.message };
  }
});
ipcMain.handle("markDone-todo", async (_event, state, id) => {
  try {
    const res = await pool.query(
      "UPDATE checkin SET markdone = $1 WHERE id = $2 RETURNING *",
      [state, id]
    );
    return { success: true, data: res.rows[0] };
  } catch (err) {
    return { success: false, error: err.message };
  }
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
    win = null;
  }
});
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
app.whenReady().then(createWindow);
export {
  MAIN_DIST,
  RENDERER_DIST,
  VITE_DEV_SERVER_URL
};
