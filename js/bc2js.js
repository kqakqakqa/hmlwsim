const BC2JS = (() => {
const reader = (() => {
'use strict';

const OPCODES = {"main":[["CBC_EXT_OPCODE",0,""],["CBC_JUMP_FORWARD",24,"F"],["CBC_JUMP_FORWARD_2",24,"F"],["CBC_JUMP_FORWARD_3",24,"F"],["CBC_POP",0,""],["CBC_JUMP_BACKWARD",8,"B"],["CBC_JUMP_BACKWARD_2",8,"B"],["CBC_JUMP_BACKWARD_3",8,"B"],["CBC_POP_BLOCK",0,""],["CBC_BRANCH_IF_TRUE_FORWARD",24,"F"],["CBC_BRANCH_IF_TRUE_FORWARD_2",24,"F"],["CBC_BRANCH_IF_TRUE_FORWARD_3",24,"F"],["CBC_THROW",0,""],["CBC_BRANCH_IF_TRUE_BACKWARD",8,"B"],["CBC_BRANCH_IF_TRUE_BACKWARD_2",8,"B"],["CBC_BRANCH_IF_TRUE_BACKWARD_3",8,"B"],["CBC_CONTEXT_END",0,""],["CBC_BRANCH_IF_FALSE_FORWARD",24,"F"],["CBC_BRANCH_IF_FALSE_FORWARD_2",24,"F"],["CBC_BRANCH_IF_FALSE_FORWARD_3",24,"F"],["CBC_CREATE_OBJECT",0,""],["CBC_BRANCH_IF_FALSE_BACKWARD",8,"B"],["CBC_BRANCH_IF_FALSE_BACKWARD_2",8,"B"],["CBC_BRANCH_IF_FALSE_BACKWARD_3",8,"B"],["CBC_SET_PROPERTY",1,""],["CBC_JUMP_FORWARD_EXIT_CONTEXT",24,"F"],["CBC_JUMP_FORWARD_EXIT_CONTEXT_2",24,"F"],["CBC_JUMP_FORWARD_EXIT_CONTEXT_3",24,"F"],["CBC_CREATE_ARRAY",0,""],["CBC_BRANCH_IF_LOGICAL_TRUE",24,"F"],["CBC_BRANCH_IF_LOGICAL_TRUE_2",24,"F"],["CBC_BRANCH_IF_LOGICAL_TRUE_3",24,"F"],["CBC_ARRAY_APPEND",20,""],["CBC_BRANCH_IF_LOGICAL_FALSE",24,"F"],["CBC_BRANCH_IF_LOGICAL_FALSE_2",24,"F"],["CBC_BRANCH_IF_LOGICAL_FALSE_3",24,"F"],["CBC_PUSH_ELISION",0,""],["CBC_BRANCH_IF_STRICT_EQUAL",24,"F"],["CBC_BRANCH_IF_STRICT_EQUAL_2",24,"F"],["CBC_BRANCH_IF_STRICT_EQUAL_3",24,"F"],["CBC_PUSH_NULL",0,""],["CBC_BLOCK_CREATE_CONTEXT",24,"F"],["CBC_BLOCK_CREATE_CONTEXT_2",24,"F"],["CBC_BLOCK_CREATE_CONTEXT_3",24,"F"],["CBC_PUSH_LITERAL",1,""],["CBC_PUSH_TWO_LITERALS",3,""],["CBC_PUSH_THIS_LITERAL",1,""],["CBC_PUSH_THREE_LITERALS",2,""],["CBC_PUSH_UNDEFINED",0,""],["CBC_PUSH_TRUE",0,""],["CBC_PUSH_FALSE",0,""],["CBC_PUSH_THIS",0,""],["CBC_PUSH_NUMBER_0",0,""],["CBC_PUSH_NUMBER_POS_BYTE",4,""],["CBC_PUSH_NUMBER_NEG_BYTE",4,""],["CBC_PUSH_PROP",0,""],["CBC_PUSH_PROP_LITERAL",1,""],["CBC_PUSH_PROP_LITERAL_LITERAL",3,""],["CBC_PUSH_PROP_THIS_LITERAL",1,""],["CBC_PUSH_IDENT_REFERENCE",1,""],["CBC_PUSH_PROP_REFERENCE",0,""],["CBC_PUSH_PROP_LITERAL_REFERENCE",1,""],["CBC_PUSH_PROP_LITERAL_LITERAL_REFERENCE",3,""],["CBC_PUSH_PROP_THIS_LITERAL_REFERENCE",1,""],["CBC_NEW",20,""],["CBC_NEW0",0,""],["CBC_NEW1",0,""],["CBC_EVAL",0,""],["CBC_CHECK_VAR",1,""],["CBC_CHECK_LET",1,""],["CBC_CREATE_VAR",1,""],["CBC_CREATE_LET",1,""],["CBC_CREATE_CONST",1,""],["CBC_CREATE_LOCAL",1,""],["CBC_INIT_ARG_OR_CATCH",1,""],["CBC_INIT_LET",1,""],["CBC_INIT_CONST",1,""],["CBC_INIT_ARG_OR_FUNC",3,""],["CBC_CREATE_VAR_EVAL",1,""],["CBC_CREATE_VAR_FUNC_EVAL",3,""],["CBC_SET_VAR_FUNC",3,""],["CBC_SET_BYTECODE_PTR",0,""],["CBC_RETURN",0,""],["CBC_RETURN_WITH_BLOCK",0,""],["CBC_RETURN_WITH_LITERAL",1,""],["CBC_SET_LITERAL_PROPERTY",3,""],["CBC_COPY_TO_GLOBAL",3,""],["CBC_BREAKPOINT_ENABLED",0,""],["CBC_BREAKPOINT_DISABLED",0,""],["CBC_PLUS",0,""],["CBC_PLUS_LITERAL",1,""],["CBC_NEGATE",0,""],["CBC_NEGATE_LITERAL",1,""],["CBC_LOGICAL_NOT",0,""],["CBC_LOGICAL_NOT_LITERAL",1,""],["CBC_BIT_NOT",0,""],["CBC_BIT_NOT_LITERAL",1,""],["CBC_VOID",0,""],["CBC_VOID_LITERAL",1,""],["CBC_TYPEOF",0,""],["CBC_TYPEOF_IDENT",1,""],["CBC_BIT_OR",0,""],["CBC_BIT_OR_RIGHT_LITERAL",1,""],["CBC_BIT_OR_TWO_LITERALS",3,""],["CBC_BIT_XOR",0,""],["CBC_BIT_XOR_RIGHT_LITERAL",1,""],["CBC_BIT_XOR_TWO_LITERALS",3,""],["CBC_BIT_AND",0,""],["CBC_BIT_AND_RIGHT_LITERAL",1,""],["CBC_BIT_AND_TWO_LITERALS",3,""],["CBC_EQUAL",0,""],["CBC_EQUAL_RIGHT_LITERAL",1,""],["CBC_EQUAL_TWO_LITERALS",3,""],["CBC_NOT_EQUAL",0,""],["CBC_NOT_EQUAL_RIGHT_LITERAL",1,""],["CBC_NOT_EQUAL_TWO_LITERALS",3,""],["CBC_STRICT_EQUAL",0,""],["CBC_STRICT_EQUAL_RIGHT_LITERAL",1,""],["CBC_STRICT_EQUAL_TWO_LITERALS",3,""],["CBC_STRICT_NOT_EQUAL",0,""],["CBC_STRICT_NOT_EQUAL_RIGHT_LITERAL",1,""],["CBC_STRICT_NOT_EQUAL_TWO_LITERALS",3,""],["CBC_LESS",0,""],["CBC_LESS_RIGHT_LITERAL",1,""],["CBC_LESS_TWO_LITERALS",3,""],["CBC_GREATER",0,""],["CBC_GREATER_RIGHT_LITERAL",1,""],["CBC_GREATER_TWO_LITERALS",3,""],["CBC_LESS_EQUAL",0,""],["CBC_LESS_EQUAL_RIGHT_LITERAL",1,""],["CBC_LESS_EQUAL_TWO_LITERALS",3,""],["CBC_GREATER_EQUAL",0,""],["CBC_GREATER_EQUAL_RIGHT_LITERAL",1,""],["CBC_GREATER_EQUAL_TWO_LITERALS",3,""],["CBC_IN",0,""],["CBC_IN_RIGHT_LITERAL",1,""],["CBC_IN_TWO_LITERALS",3,""],["CBC_INSTANCEOF",0,""],["CBC_INSTANCEOF_RIGHT_LITERAL",1,""],["CBC_INSTANCEOF_TWO_LITERALS",3,""],["CBC_LEFT_SHIFT",0,""],["CBC_LEFT_SHIFT_RIGHT_LITERAL",1,""],["CBC_LEFT_SHIFT_TWO_LITERALS",3,""],["CBC_RIGHT_SHIFT",0,""],["CBC_RIGHT_SHIFT_RIGHT_LITERAL",1,""],["CBC_RIGHT_SHIFT_TWO_LITERALS",3,""],["CBC_UNS_RIGHT_SHIFT",0,""],["CBC_UNS_RIGHT_SHIFT_RIGHT_LITERAL",1,""],["CBC_UNS_RIGHT_SHIFT_TWO_LITERALS",3,""],["CBC_ADD",0,""],["CBC_ADD_RIGHT_LITERAL",1,""],["CBC_ADD_TWO_LITERALS",3,""],["CBC_SUBTRACT",0,""],["CBC_SUBTRACT_RIGHT_LITERAL",1,""],["CBC_SUBTRACT_TWO_LITERALS",3,""],["CBC_MULTIPLY",0,""],["CBC_MULTIPLY_RIGHT_LITERAL",1,""],["CBC_MULTIPLY_TWO_LITERALS",3,""],["CBC_DIVIDE",0,""],["CBC_DIVIDE_RIGHT_LITERAL",1,""],["CBC_DIVIDE_TWO_LITERALS",3,""],["CBC_MODULO",0,""],["CBC_MODULO_RIGHT_LITERAL",1,""],["CBC_MODULO_TWO_LITERALS",3,""],["CBC_EXPONENTIATION",0,""],["CBC_EXPONENTIATION_RIGHT_LITERAL",1,""],["CBC_EXPONENTIATION_TWO_LITERALS",3,""],["CBC_DELETE_PUSH_RESULT",0,""],["CBC_DELETE_IDENT_PUSH_RESULT",1,""],["CBC_PRE_INCR",0,""],["CBC_PRE_INCR_PUSH_RESULT",0,""],["CBC_PRE_INCR_BLOCK",0,""],["CBC_PRE_INCR_IDENT",1,""],["CBC_PRE_INCR_IDENT_PUSH_RESULT",1,""],["CBC_PRE_INCR_IDENT_BLOCK",1,""],["CBC_PRE_DECR",0,""],["CBC_PRE_DECR_PUSH_RESULT",0,""],["CBC_PRE_DECR_BLOCK",0,""],["CBC_PRE_DECR_IDENT",1,""],["CBC_PRE_DECR_IDENT_PUSH_RESULT",1,""],["CBC_PRE_DECR_IDENT_BLOCK",1,""],["CBC_POST_INCR",0,""],["CBC_POST_INCR_PUSH_RESULT",0,""],["CBC_POST_INCR_BLOCK",0,""],["CBC_POST_INCR_IDENT",1,""],["CBC_POST_INCR_IDENT_PUSH_RESULT",1,""],["CBC_POST_INCR_IDENT_BLOCK",1,""],["CBC_POST_DECR",0,""],["CBC_POST_DECR_PUSH_RESULT",0,""],["CBC_POST_DECR_BLOCK",0,""],["CBC_POST_DECR_IDENT",1,""],["CBC_POST_DECR_IDENT_PUSH_RESULT",1,""],["CBC_POST_DECR_IDENT_BLOCK",1,""],["CBC_CALL",20,""],["CBC_CALL_PUSH_RESULT",20,""],["CBC_CALL_BLOCK",20,""],["CBC_CALL_PROP",20,""],["CBC_CALL_PROP_PUSH_RESULT",20,""],["CBC_CALL_PROP_BLOCK",20,""],["CBC_CALL0",0,""],["CBC_CALL0_PUSH_RESULT",0,""],["CBC_CALL0_BLOCK",0,""],["CBC_CALL0_PROP",0,""],["CBC_CALL0_PROP_PUSH_RESULT",0,""],["CBC_CALL0_PROP_BLOCK",0,""],["CBC_CALL1",0,""],["CBC_CALL1_PUSH_RESULT",0,""],["CBC_CALL1_BLOCK",0,""],["CBC_CALL1_PROP",0,""],["CBC_CALL1_PROP_PUSH_RESULT",0,""],["CBC_CALL1_PROP_BLOCK",0,""],["CBC_CALL2",0,""],["CBC_CALL2_PUSH_RESULT",0,""],["CBC_CALL2_BLOCK",0,""],["CBC_CALL2_PROP",0,""],["CBC_CALL2_PROP_PUSH_RESULT",0,""],["CBC_CALL2_PROP_BLOCK",0,""],["CBC_ASSIGN",0,""],["CBC_ASSIGN_PUSH_RESULT",0,""],["CBC_ASSIGN_BLOCK",0,""],["CBC_ASSIGN_SET_IDENT",1,""],["CBC_ASSIGN_SET_IDENT_PUSH_RESULT",1,""],["CBC_ASSIGN_SET_IDENT_BLOCK",1,""],["CBC_ASSIGN_LITERAL_SET_IDENT",3,""],["CBC_ASSIGN_LITERAL_SET_IDENT_PUSH_RESULT",3,""],["CBC_ASSIGN_LITERAL_SET_IDENT_BLOCK",3,""],["CBC_ASSIGN_PROP_LITERAL",1,""],["CBC_ASSIGN_PROP_LITERAL_PUSH_RESULT",1,""],["CBC_ASSIGN_PROP_LITERAL_BLOCK",1,""],["CBC_ASSIGN_PROP_THIS_LITERAL",1,""],["CBC_ASSIGN_PROP_THIS_LITERAL_PUSH_RESULT",1,""],["CBC_ASSIGN_PROP_THIS_LITERAL_BLOCK",1,""],["CBC_MOV_IDENT",1,""],["CBC_ASSIGN_LET_CONST",1,""],["CBC_ASSIGN_LET_CONST_LITERAL",3,""],["CBC_ASSIGN_SUPER",0,""],["CBC_ASSIGN_SUPER_PUSH_RESULT",0,""],["CBC_ASSIGN_SUPER_BLOCK",0,""],["CBC_END",0,""]],"ext":[["CBC_EXT_NOP",0,""],["CBC_EXT_WITH_CREATE_CONTEXT",24,"F"],["CBC_EXT_WITH_CREATE_CONTEXT_2",24,"F"],["CBC_EXT_WITH_CREATE_CONTEXT_3",24,"F"],["CBC_EXT_FOR_IN_GET_NEXT",0,""],["CBC_EXT_FOR_IN_CREATE_CONTEXT",24,"F"],["CBC_EXT_FOR_IN_CREATE_CONTEXT_2",24,"F"],["CBC_EXT_FOR_IN_CREATE_CONTEXT_3",24,"F"],["CBC_EXT_SET_GETTER",3,""],["CBC_EXT_BRANCH_IF_FOR_IN_HAS_NEXT",8,"B"],["CBC_EXT_BRANCH_IF_FOR_IN_HAS_NEXT_2",8,"B"],["CBC_EXT_BRANCH_IF_FOR_IN_HAS_NEXT_3",8,"B"],["CBC_EXT_FOR_OF_GET_NEXT",0,""],["CBC_EXT_FOR_OF_CREATE_CONTEXT",24,"F"],["CBC_EXT_FOR_OF_CREATE_CONTEXT_2",24,"F"],["CBC_EXT_FOR_OF_CREATE_CONTEXT_3",24,"F"],["CBC_EXT_PUSH_NAMED_FUNC_EXPRESSION",3,""],["CBC_EXT_BRANCH_IF_FOR_OF_HAS_NEXT",8,"B"],["CBC_EXT_BRANCH_IF_FOR_OF_HAS_NEXT_2",8,"B"],["CBC_EXT_BRANCH_IF_FOR_OF_HAS_NEXT_3",8,"B"],["CBC_EXT_SET_SETTER",3,""],["CBC_EXT_TRY_CREATE_CONTEXT",24,"F"],["CBC_EXT_TRY_CREATE_CONTEXT_2",24,"F"],["CBC_EXT_TRY_CREATE_CONTEXT_3",24,"F"],["CBC_EXT_TRY_CREATE_ENV",0,""],["CBC_EXT_CATCH",24,"F"],["CBC_EXT_CATCH_2",24,"F"],["CBC_EXT_CATCH_3",24,"F"],["CBC_EXT_RESOLVE_BASE",0,""],["CBC_EXT_FINALLY",24,"F"],["CBC_EXT_FINALLY_2",24,"F"],["CBC_EXT_FINALLY_3",24,"F"],["CBC_EXT_INITIALIZER_PUSH_PROP",0,""],["CBC_EXT_DEFAULT_INITIALIZER",24,"F"],["CBC_EXT_DEFAULT_INITIALIZER_2",24,"F"],["CBC_EXT_DEFAULT_INITIALIZER_3",24,"F"],["CBC_EXT_PUSH_LITERAL_PUSH_NUMBER_0",1,""],["CBC_EXT_PUSH_LITERAL_PUSH_NUMBER_POS_BYTE",5,""],["CBC_EXT_PUSH_LITERAL_PUSH_NUMBER_NEG_BYTE",5,""],["CBC_EXT_CREATE_VAR_EVAL",1,""],["CBC_EXT_CREATE_VAR_FUNC_EVAL",3,""],["CBC_EXT_COPY_FROM_ARG",1,""],["CBC_EXT_STRING_CONCAT",0,""],["CBC_EXT_STRING_CONCAT_RIGHT_LITERAL",1,""],["CBC_EXT_STRING_CONCAT_TWO_LITERALS",3,""],["CBC_EXT_GET_TAGGED_TEMPLATE_LITERAL",4,""],["CBC_EXT_CLONE_CONTEXT",0,""],["CBC_EXT_CLONE_FULL_CONTEXT",0,""],["CBC_EXT_RESOURCE_NAME",0,""],["CBC_EXT_LINE",0,""],["CBC_EXT_ERROR",0,""],["CBC_EXT_THROW_REFERENCE_ERROR",0,""],["CBC_EXT_THROW_ASSIGN_CONST_ERROR",0,""],["CBC_EXT_REQUIRE_OBJECT_COERCIBLE",0,""],["CBC_EXT_SET_FUNCTION_NAME",1,""],["CBC_EXT_SET_CLASS_NAME",1,""],["CBC_EXT_SET_COMPUTED_FUNCTION_NAME",0,""],["CBC_EXT_SET_COMPUTED_GETTER_NAME",0,""],["CBC_EXT_SET_COMPUTED_SETTER_NAME",0,""],["CBC_EXT_SET_COMPUTED_PROPERTY",0,""],["CBC_EXT_SET_COMPUTED_PROPERTY_LITERAL",1,""],["CBC_EXT_SET_COMPUTED_GETTER",0,""],["CBC_EXT_SET_COMPUTED_SETTER",0,""],["CBC_EXT_SET_STATIC_PROPERTY_LITERAL",3,""],["CBC_EXT_SET_STATIC_COMPUTED_PROPERTY",0,""],["CBC_EXT_SET_STATIC_GETTER",3,""],["CBC_EXT_SET_STATIC_SETTER",3,""],["CBC_EXT_SET_STATIC_COMPUTED_GETTER",0,""],["CBC_EXT_SET_STATIC_COMPUTED_SETTER",0,""],["CBC_EXT_SET__PROTO__",0,""],["CBC_EXT_PUSH_NAMED_CLASS_ENV",1,""],["CBC_EXT_PUSH_ANONYMOUS_CLASS_ENV",0,""],["CBC_EXT_PUSH_IMPLICIT_CONSTRUCTOR",0,""],["CBC_EXT_PUSH_IMPLICIT_CONSTRUCTOR_HERITAGE",0,""],["CBC_EXT_INIT_CLASS",0,""],["CBC_EXT_FINALIZE_NAMED_CLASS",1,""],["CBC_EXT_FINALIZE_ANONYMOUS_CLASS",0,""],["CBC_EXT_PUSH_SUPER",0,""],["CBC_EXT_PUSH_SUPER_CONSTRUCTOR",0,""],["CBC_EXT_PUSH_SUPER_PROP",0,""],["CBC_EXT_SUPER_PROP_REFERENCE",0,""],["CBC_EXT_PUSH_SUPER_PROP_LITERAL",1,""],["CBC_EXT_SUPER_PROP_LITERAL_REFERENCE",1,""],["CBC_EXT_SUPER_PROP_ASSIGNMENT_REFERENCE",0,""],["CBC_EXT_SUPER_PROP_LITERAL_ASSIGNMENT_REFERENCE",1,""],["CBC_EXT_RESOLVE_LEXICAL_THIS",0,""],["CBC_EXT_LOCAL_EVAL",4,""],["CBC_EXT_SUPER_CALL",20,""],["CBC_EXT_SUPER_CALL_PUSH_RESULT",20,""],["CBC_EXT_SUPER_CALL_BLOCK",20,""],["CBC_EXT_SPREAD_SUPER_CALL",20,""],["CBC_EXT_SPREAD_SUPER_CALL_PUSH_RESULT",20,""],["CBC_EXT_SPREAD_SUPER_CALL_BLOCK",20,""],["CBC_EXT_SPREAD_CALL",20,""],["CBC_EXT_SPREAD_CALL_PUSH_RESULT",20,""],["CBC_EXT_SPREAD_CALL_BLOCK",20,""],["CBC_EXT_SPREAD_CALL_PROP",20,""],["CBC_EXT_SPREAD_CALL_PROP_PUSH_RESULT",20,""],["CBC_EXT_SPREAD_CALL_PROP_BLOCK",20,""],["CBC_EXT_PUSH_SPREAD_ELEMENT",0,""],["CBC_EXT_SPREAD_ARRAY_APPEND",20,""],["CBC_EXT_REST_INITIALIZER",0,""],["CBC_EXT_REST_INITIALIZER_2",0,""],["CBC_EXT_REST_INITIALIZER_3",0,""],["CBC_EXT_INITIALIZER_PUSH_PROP_LITERAL",1,""],["CBC_EXT_SPREAD_NEW",20,""],["CBC_EXT_GET_ITERATOR",0,""],["CBC_EXT_ITERATOR_STEP",0,""],["CBC_EXT_ITERATOR_STEP_2",0,""],["CBC_EXT_ITERATOR_STEP_3",0,""],["CBC_EXT_ITERATOR_CLOSE",0,""],["CBC_EXT_CREATE_GENERATOR",0,""],["CBC_EXT_YIELD",0,""],["CBC_EXT_YIELD_ITERATOR",0,""],["CBC_EXT_AWAIT",0,""],["CBC_EXT_ASYNC_EXIT",0,""],["CBC_EXT_RETURN",0,""],["CBC_EXT_RETURN_UNDEFINED",0,""],["CBC_EXT_PUSH_NEW_TARGET",0,""],["CBC_EXT_END",0,""]]};
const textDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
const byteView = bytes => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

const BIN_OPS = {
  CBC_BIT_OR: '|', CBC_BIT_XOR: '^', CBC_BIT_AND: '&',
  CBC_EQUAL: '==', CBC_NOT_EQUAL: '!=', CBC_STRICT_EQUAL: '===', CBC_STRICT_NOT_EQUAL: '!==',
  CBC_LESS: '<', CBC_GREATER: '>', CBC_LESS_EQUAL: '<=', CBC_GREATER_EQUAL: '>=',
  CBC_IN: 'in', CBC_INSTANCEOF: 'instanceof',
  CBC_LEFT_SHIFT: '<<', CBC_RIGHT_SHIFT: '>>', CBC_UNS_RIGHT_SHIFT: '>>>',
  CBC_ADD: '+', CBC_SUBTRACT: '-', CBC_MULTIPLY: '*', CBC_DIVIDE: '/', CBC_MODULO: '%', CBC_EXPONENTIATION: '**',
};

function parseSnapshot(buffer) {
  // HAP 文件可能是带偏移的 Uint8Array，读值时不能把底层整个缓冲区当成文件。
  if (buffer instanceof ArrayBuffer) buffer = new Uint8Array(buffer);
  else if (ArrayBuffer.isView(buffer)) buffer = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  else throw new TypeError('JerryScript 快照必须是 ArrayBuffer 或字节视图');
  const view = byteView(buffer);
  if (buffer.length < 24) throw new Error('快照太短');
  if (view.getUint32(0) !== 0x4a525259) throw new Error('缺少 JRRY 魔数');
  const version = view.getUint32(4, true);
  if (version !== 49) throw new Error('目前只支持 JERRY_SNAPSHOT_VERSION 49，实际是 ' + version);
  const litTableOffset = view.getUint32(12, true);
  const numberOfFuncs = view.getUint32(16, true);
  if (litTableOffset > buffer.length || litTableOffset < 24) throw new Error('快照字面量表偏移非法');
  const firstBlock = 20 + numberOfFuncs * 4;
  if (!numberOfFuncs || firstBlock > litTableOffset) throw new Error('快照函数表越界');
  const funcOffsets = [];
  for (let i = 0; i < numberOfFuncs; i++) funcOffsets.push(view.getUint32(20 + i * 4, true) & ~1);
  if (funcOffsets[0] < firstBlock || funcOffsets[0] >= litTableOffset) throw new Error('快照入口函数偏移非法');

  const blocks = [];
  const byOffset = new Map();
  let off = funcOffsets[0];
  let index = 0;
  while (off < litTableOffset) {
    const block = parseBlock(buffer, off, index, litTableOffset);
    blocks.push(block);
    byOffset.set(off, block);
    off += block.total;
    index++;
  }
  if (off !== litTableOffset) throw new Error('函数块未恰好排到字面量表');
  return { buffer, version, litTableOffset, funcOffsets, blocks, byOffset, root: blocks[0] };
}

function parseBlock(buffer, off, index, litTableOffset) {
  const view = byteView(buffer);
  const size = view.getUint16(off, true);
  const refs = view.getUint16(off + 2, true);
  const flags = view.getUint16(off + 4, true);
  if (!size) throw new Error('0x' + off.toString(16) + ' 函数块大小为 0');
  const total = size * 8;
  if (off + total > litTableOffset) throw new Error('0x' + off.toString(16) + ' 函数块越过字面量表');
  const u16 = !!(flags & 2);
  let args, hdr;
  if (u16) {
    args = { stack: view.getUint16(off + 6, true), arg: view.getUint16(off + 8, true), reg: view.getUint16(off + 10, true), ident: view.getUint16(off + 12, true), cnst: view.getUint16(off + 14, true), litend: view.getUint16(off + 16, true) };
    hdr = 20;
  } else {
    args = { stack: buffer[off + 6], arg: buffer[off + 7], reg: buffer[off + 8], ident: buffer[off + 9], cnst: buffer[off + 10], litend: buffer[off + 11] };
    hdr = 12;
  }
  const count = args.litend - args.reg;
  if (count < 0) throw new Error('0x' + off.toString(16) + ' 字面量范围非法');
  const bcStart = off + hdr + count * 4;
  if (bcStart > off + total) throw new Error('0x' + off.toString(16) + ' 字面量槽超出函数块');
  const slots = [];
  for (let i = 0; i < count; i++) slots.push(view.getUint32(off + hdr + i * 4, true));
  const block = {
    index, off, size, refs, flags, u16, args, total,
    bcStart, bcEnd: off + total, bcLen: off + total - bcStart,
    slots,
    instructions: [],
  };
  block.rawLiteral = (idx) => {
    if (idx < args.reg || idx >= args.litend) throw new Error('字面量索引越界 ' + idx);
    return slots[idx - args.reg];
  };
  return block;
}

function decodeText(buffer, start, len) {
  return textDecoder.decode(buffer.subarray(start, start + len));
}

// 字面量表里字符串和浮点数混排，只有拿到偏移后才知道该按哪种读
function decodeLiteralValue(snapshot, raw) {
  const { buffer, litTableOffset } = snapshot;
  const view = byteView(buffer);
  const type = raw & 7;
  if (type === 0) {
    if (raw & 8) {
      const names = ['empty', 'error', 'false', 'true', 'undefined', 'null', 'hole', 'not_found'];
      return { kind: 'simple', name: names[raw >>> 4] || ('simple_' + (raw >>> 4)) };
    }
    return { kind: 'number', value: (raw | 0) >> 4 };
  }
  if (type === 7) {
    const offset = raw >>> 4;
    if (offset * 1 + litTableOffset >= buffer.length) throw new Error('字面量表偏移越界 0x' + offset.toString(16));
    if (raw & 8) return { kind: 'number', value: view.getFloat64(litTableOffset + offset, true) };
    const abs = litTableOffset + offset;
    const len = view.getUint16(abs, true);
    if (abs + 2 + len > buffer.length) throw new Error('字符串字面量越界 @0x' + offset.toString(16));
    return { kind: 'string', value: decodeText(buffer, abs + 2, len) };
  }
  return { kind: 'other', raw };
}

function normalizeOpcode(ins) {
  if (!ins.dir) return ins.name;
  return ins.name.replace(/_[23]$/, '');
}

function isTerminal(n) {
  return n === 'CBC_RETURN' || n === 'CBC_RETURN_WITH_BLOCK' || n === 'CBC_RETURN_WITH_LITERAL'
    || n === 'CBC_THROW' || n === 'CBC_THROW_REFERENCE_ERROR' || n === 'CBC_EXT_RETURN'
    || n === 'CBC_EXT_RETURN_UNDEFINED';
}

function decodeInstructions(snapshot, block) {
  if (block.instructions.length) return block.instructions;
  const { buffer } = snapshot;
  const args = block.args;
  const full = !!(block.flags & 1);
  const limit = full ? 128 : 255;
  const delta = full ? 0x8000 : 0xfe01;
  const out = [];
  let p = block.bcStart;
  const end = block.bcEnd;
  try {
    while (p < end) {
      const start = p;
      const opcode = buffer[p++];
      let table = OPCODES.main;
      let index = opcode;
      let info = table[index];
      if (!info) throw new Error('未知操作码 0x' + opcode.toString(16));
      if (opcode === 0) {
        if (p >= end) throw new Error('扩展操作码被截断');
        index = buffer[p++];
        table = OPCODES.ext;
        info = table[index];
        if (!info) throw new Error('未知扩展操作码 0x' + index.toString(16));
      }
      const [name, flags, dir] = info;
      const lits = [];
      let lf = flags;
      while (lf & 3) {
        if (p >= end) throw new Error('字面量操作数被截断');
        let idx = buffer[p++];
        if (idx >= limit) {
          idx = ((idx << 8) | buffer[p++]) - delta;
        }
        lits.push(idx);
        if (lf & 2) lf = (lf & 1) ? 1 : 3;
        else break;
      }
      let byteArg = null;
      if (flags & 4) {
        if (p >= end) throw new Error('字节操作数被截断');
        byteArg = buffer[p++];
      }
      let targetRel = null;
      if (flags & 8) {
        const len = index & 3;
        let target = 0;
        for (let k = 0; k < len; k++) target = target * 256 + buffer[p++];
        const relStart = start - block.bcStart;
        targetRel = dir === 'B' ? relStart - target : relStart + target;
      }
      const ins = {
        rel: start - block.bcStart,
        abs: start,
        nextRel: p - block.bcStart,
        endAbs: p,
        name,
        flags,
        dir,
        ext: table === OPCODES.ext,
        lits,
        byteArg,
        targetRel,
        bytes: buffer.subarray(start, p),
      };
      ins.norm = normalizeOpcode(ins);
      out.push(ins);
      if (out.length > 200000) throw new Error('指令解码失控');
    }
  } catch (e) {
    block.decodeError = e;
  }
  block.instructions = out;
  block.decodeError = block.decodeError || null;
  return out;
}

/**
 * 从函数入口顺着跳转找出所有真正能执行到的指令。
 * 函数块尾部还有对齐填充和函数名等序列化数据，线性扫描会把它们误认成指令。
 */
function reachableInstructions(snapshot, block) {
  const all = decodeInstructions(snapshot, block);
  const byRel = new Map(all.map((ins) => [ins.rel, ins]));
  const seen = new Map();
  const work = [0];
  while (work.length) {
    const rel = work.pop();
    if (seen.has(rel)) continue;
    const ins = byRel.get(rel);
    if (!ins) {
      if (rel === block.bcLen) continue;
      throw new Error('函数 #' + block.index + ' 的跳转目标不在指令边界: ' + rel);
    }
    seen.set(rel, ins);
    const n = ins.norm;
    const push = (x) => { if (x != null && x !== block.bcLen && !seen.has(x)) work.push(x); };
    if (n === 'CBC_JUMP_FORWARD' || n === 'CBC_JUMP_BACKWARD') { push(ins.targetRel); continue; }
    if (isTerminal(n)) continue;
    if (ins.flags & 8) { push(ins.targetRel); push(ins.nextRel); continue; }
    push(ins.nextRel);
  }
  return [...seen.values()].sort((a, b) => a.rel - b.rel);
}

return { parseSnapshot, decodeLiteralValue, decodeInstructions, reachableInstructions, BIN_OPS, normalizeOpcode, isTerminal, OPCODES };
})();
const pretty = (() => {
'use strict';

/**
 * 直线函数还原器：没有跳转的函数按顺序做符号执行，把 VM 栈直接还原成
 * 对象/数组字面量、调用、运算和赋值。遇到不认识的形态就抛 PrettyUnsupported，
 * 由 codegen.js 退回状态机版本，保证不会生成“看起来像源码但语义错了”的函数。
 */

const { decodeLiteralValue, reachableInstructions, BIN_OPS } = reader;

class PrettyUnsupported extends Error {}

function jsNumber(n) {
  if (Number.isNaN(n)) return 'NaN';
  if (n === Infinity) return 'Infinity';
  if (n === -Infinity) return '-Infinity';
  if (Object.is(n, -0)) return '-0';
  return String(n);
}
function jsConst(lit) {
  if (lit.kind === 'string') return { code: JSON.stringify(lit.value), constValue: lit.value };
  if (lit.kind === 'number') return { code: jsNumber(lit.value), constValue: lit.value };
  if (lit.kind === 'simple') {
    if (['undefined', 'true', 'false', 'null'].includes(lit.name)) return { code: lit.name, constValue: lit.name === 'true' ? true : lit.name === 'false' ? false : lit.name === 'null' ? null : undefined, simpleName: lit.name };
    throw new PrettyUnsupported('特殊字面量: ' + lit.name);
  }
  throw new PrettyUnsupported('未知字面量: ' + JSON.stringify(lit));
}

function renderKey(key) {
  if (key.kind === 'expr' && Object.prototype.hasOwnProperty.call(key, 'constValue')) {
    const v = key.constValue;
    if (typeof v === 'string') {
      if (v === '__proto__') return '[' + JSON.stringify(v) + ']';
      if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(v)) return v;
      return JSON.stringify(v);
    }
    if (typeof v === 'number') return '[' + jsNumber(v) + ']';
  }
  return '[' + toCode(key) + ']';
}

function toCode(v) {
  if (v.kind === 'expr') return v.code;
  if (v.kind === 'obj' || v.kind === 'arr') {
    if (v.varName) return v.varName;
    return renderInline(v);
  }
  if (v.kind === 'regbase') return '$REG';
  if (v.kind === 'envbase') return '$ENV';
  throw new PrettyUnsupported('无法作为表达式: ' + v.kind);
}

function renderInline(v) {
  if (v.kind === 'expr') return v.code;
  if (v.kind === 'obj') {
    if (v.varName) return v.varName;
    const parts = v.props.map((p) => {
      const key = p.keyLiteral !== undefined && typeof p.keyLiteral === 'string' && /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(p.keyLiteral) && p.keyLiteral !== '__proto__'
        ? p.keyLiteral
        : p.keyCode;
      return key + ': ' + renderInline(p.val);
    });
    return '{' + (parts.length ? ' ' + parts.join(', ') + ' ' : '') + '}';
  }
  if (v.kind === 'arr') {
    if (v.varName) return v.varName;
    return '[' + v.items.map(renderInline).join(', ') + ']';
  }
  throw new PrettyUnsupported('无法内联: ' + v.kind);
}

function renderPretty(snapshot, block) {
  const a = block.args;
  const insns = reachableInstructions(snapshot, block);
  if (insns.some((ins) => ins.dir || /BRANCH|JUMP|FOR_IN|FOR_OF|TRY_|CATCH|FINALLY|WITH_CREATE|DEFAULT_INITIALIZER/.test(ins.norm))) {
    throw new PrettyUnsupported('函数含跳转');
  }

  const lines = [];
  const stmts = [];
  let tempSeq = 0;
  const fresh = () => '$t' + (++tempSeq);
  const emit = (s) => stmts.push('    ' + s);
  const st = [];
  let blockValue = null; // 对应 VM 的 block_result

  function pushTemp(code) {
    const name = fresh();
    emit('var ' + name + ' = ' + code + ';');
    const v = { kind: 'expr', code: name };
    return v;
  }
  function ensureVar(v) {
    if (v.kind === 'expr') return v.code;
    if ((v.kind === 'obj' || v.kind === 'arr') && !v.varName) {
      const name = fresh();
      emit('var ' + name + ' = ' + renderInline(v) + ';');
      v.varName = name;
    }
    return toCode(v);
  }
  function runtimeCode(v) {
    if (v.kind === 'obj' || v.kind === 'arr') return ensureVar(v);
    return toCode(v);
  }
  function returnCode(v) {
    if (v.kind === 'obj' || v.kind === 'arr') return v.varName || renderInline(v);
    return toCode(v);
  }

  function identName(idx) {
    if (idx < a.reg || idx >= a.ident) throw new PrettyUnsupported('不是标识符索引 ' + idx);
    const lit = decodeLiteralValue(snapshot, block.rawLiteral(idx));
    if (lit.kind !== 'string') throw new PrettyUnsupported('标识符名字面量不是字符串');
    return lit.value;
  }
  function litValue(idx) {
    if (idx < a.reg) return pushTemp('r' + idx);
    if (idx < a.ident) return pushTemp('$rt.get($env, ' + JSON.stringify(identName(idx)) + ', arguments)');
    if (idx < a.cnst) {
      const c = jsConst(decodeLiteralValue(snapshot, block.rawLiteral(idx)));
      const v = { kind: 'expr', code: c.code };
      if (Object.prototype.hasOwnProperty.call(c, 'constValue')) v.constValue = c.constValue;
      if (c.simpleName) v.simpleName = c.simpleName;
      return v;
    }
    const target = snapshot.byOffset.get(block.off + block.rawLiteral(idx));
    if (!target) throw new PrettyUnsupported('嵌套函数目标无效');
    return { kind: 'expr', code: '$bf_' + target.index + '($env)' };
  }
  function litKey(idx) {
    const v = litValue(idx);
    return v;
  }
  function setRegister(idx, value) {
    if (idx < 0 || idx >= a.reg) throw new PrettyUnsupported('寄存器越界 ' + idx);
    emit('r' + idx + ' = ' + runtimeCode(value) + ';');
  }
  function setIdent(idx, value) {
    if (idx < a.reg) return setRegister(idx, value);
    emit('$rt.set($env, ' + JSON.stringify(identName(idx)) + ', ' + runtimeCode(value) + ');');
  }
  function initBinding(idx, value) {
    if (idx < a.reg) return setRegister(idx, value);
    emit('$rt.init($env, ' + JSON.stringify(identName(idx)) + ', ' + runtimeCode(value) + ');');
  }
  function makeKeyInfo(key) {
    return {
      keyLiteral: key.kind === 'expr' && Object.prototype.hasOwnProperty.call(key, 'constValue') ? key.constValue : undefined,
      keyCode: renderKey(key),
    };
  }
  function setProperty(target, key, value) {
    if ((target.kind === 'obj' || target.kind === 'arr') && !target.varName) {
      if (target.kind === 'arr') throw new PrettyUnsupported('对未落地的数组字面量直接设属性');
      const info = makeKeyInfo(key);
      target.props.push({ keyLiteral: info.keyLiteral, keyCode: info.keyCode, val: value });
      return;
    }
    const objCode = ensureVar(target);
    emit(objCode + '[' + toCode(key) + '] = ' + runtimeCode(value) + ';');
  }
  function popValue() {
    if (!st.length) throw new PrettyUnsupported('表达式栈下溢');
    return st.pop();
  }

  function emitBinary(base, variant, op, lits) {
    let left, right;
    if (variant === '') { right = popValue(); left = popValue(); }
    else if (variant === 'RIGHT_LITERAL') { left = popValue(); right = litValue(lits[0]); }
    else { left = litValue(lits[0]); right = litValue(lits[1]); }
    return pushTemp('(' + toCode(left) + ' ' + op + ' ' + toCode(right) + ')');
  }
  function binaryInfo(n) {
    for (const base of Object.keys(BIN_OPS)) {
      if (n === base) return { base, variant: '' };
      if (n === base + '_RIGHT_LITERAL') return { base, variant: 'RIGHT_LITERAL' };
      if (n === base + '_TWO_LITERALS') return { base, variant: 'TWO_LITERALS' };
    }
    return null;
  }

  for (const ins of insns) {
    const n = ins.norm;
    const lits = ins.lits;

    if (n === 'CBC_NOP') continue;

    // ---- 压栈 ----
    if (n === 'CBC_PUSH_LITERAL') st.push(litValue(lits[0]));
    else if (n === 'CBC_PUSH_TWO_LITERALS') { st.push(litValue(lits[0])); st.push(litValue(lits[1])); }
    else if (n === 'CBC_PUSH_THREE_LITERALS') { st.push(litValue(lits[0])); st.push(litValue(lits[1])); st.push(litValue(lits[2])); }
    else if (n === 'CBC_PUSH_THIS_LITERAL') { st.push({ kind: 'expr', code: 'this' }); st.push(litValue(lits[0])); }
    else if (n === 'CBC_PUSH_UNDEFINED') st.push({ kind: 'expr', code: 'undefined', simpleName: 'undefined', constValue: undefined });
    else if (n === 'CBC_PUSH_TRUE') st.push({ kind: 'expr', code: 'true', constValue: true });
    else if (n === 'CBC_PUSH_FALSE') st.push({ kind: 'expr', code: 'false', constValue: false });
    else if (n === 'CBC_PUSH_NULL') st.push({ kind: 'expr', code: 'null', constValue: null });
    else if (n === 'CBC_PUSH_THIS') st.push({ kind: 'expr', code: 'this' });
    else if (n === 'CBC_PUSH_NUMBER_0') st.push({ kind: 'expr', code: '0', constValue: 0 });
    else if (n === 'CBC_PUSH_NUMBER_POS_BYTE') { const num = ins.byteArg + 1; st.push({ kind: 'expr', code: String(num), constValue: num }); }
    else if (n === 'CBC_PUSH_NUMBER_NEG_BYTE') { const num = -(ins.byteArg + 1); st.push({ kind: 'expr', code: String(num), constValue: num }); }
    else if (n === 'CBC_EXT_PUSH_LITERAL_PUSH_NUMBER_0') { st.push(litValue(lits[0])); st.push({ kind: 'expr', code: '0', constValue: 0 }); }
    else if (n === 'CBC_EXT_PUSH_LITERAL_PUSH_NUMBER_POS_BYTE') { const num = ins.byteArg + 1; st.push(litValue(lits[0])); st.push({ kind: 'expr', code: String(num), constValue: num }); }
    else if (n === 'CBC_EXT_PUSH_LITERAL_PUSH_NUMBER_NEG_BYTE') { const num = -(ins.byteArg + 1); st.push(litValue(lits[0])); st.push({ kind: 'expr', code: String(num), constValue: num }); }

    // ---- 对象和数组 ----
    else if (n === 'CBC_CREATE_OBJECT') st.push({ kind: 'obj', props: [] });
    else if (n === 'CBC_CREATE_ARRAY') st.push({ kind: 'arr', items: [] });
    else if (n === 'CBC_SET_PROPERTY') {
      const value = popValue();
      const key = litKey(lits[0]);
      if (!st.length) throw new PrettyUnsupported('SET_PROPERTY 时没有对象');
      setProperty(st[st.length - 1], key, value);
    } else if (n === 'CBC_SET_LITERAL_PROPERTY') {
      const value = litValue(lits[0]);
      const key = litKey(lits[1]);
      if (!st.length) throw new PrettyUnsupported('SET_LITERAL_PROPERTY 时没有对象');
      setProperty(st[st.length - 1], key, value);
    } else if (n === 'CBC_ARRAY_APPEND') {
      const count = ins.byteArg;
      if (count <= 0) continue;
      const vals = st.splice(st.length - count, count);
      if (!st.length) throw new PrettyUnsupported('ARRAY_APPEND 时没有数组');
      const arr = st[st.length - 1];
      if (arr.kind === 'arr' && !arr.varName) {
        for (const v of vals) arr.items.push(v);
      } else {
        const arrCode = ensureVar(arr);
        for (const v of vals) emit(arrCode + '.push(' + runtimeCode(v) + ');');
      }
    } else if (n === 'CBC_POP') { popValue(); }
    else if (n === 'CBC_POP_BLOCK') { blockValue = popValue(); }

    // ---- 属性读取 / 引用三元组 ----
    else if (n === 'CBC_PUSH_PROP') {
      const key = popValue();
      const base = popValue();
      st.push(pushTemp('(' + toCode(base) + ')[' + toCode(key) + ']'));
    } else if (n === 'CBC_PUSH_PROP_LITERAL') {
      const base = popValue();
      const key = litValue(lits[0]);
      st.push(pushTemp('(' + toCode(base) + ')[' + toCode(key) + ']'));
    } else if (n === 'CBC_PUSH_PROP_LITERAL_LITERAL') {
      const base = litValue(lits[0]);
      const key = litValue(lits[1]);
      st.push(pushTemp('(' + toCode(base) + ')[' + toCode(key) + ']'));
    } else if (n === 'CBC_PUSH_PROP_THIS_LITERAL') {
      const key = litValue(lits[0]);
      st.push(pushTemp('this[' + toCode(key) + ']'));
    } else if (n === 'CBC_PUSH_PROP_REFERENCE') {
      const base = st[st.length - 2], key = st[st.length - 1];
      if (!base || !key) throw new PrettyUnsupported('PUSH_PROP_REFERENCE 栈不足');
      if (base.kind === 'obj' || base.kind === 'arr') ensureVar(base);
      st.push(pushTemp('(' + toCode(base) + ')[' + toCode(key) + ']'));
    } else if (n === 'CBC_PUSH_PROP_LITERAL_REFERENCE') {
      const base = popValue();
      const key = litValue(lits[0]);
      st.push({ kind: 'expr', code: runtimeCode(base) });
      st.push(key);
      st.push(pushTemp('(' + toCode(base) + ')[' + toCode(key) + ']'));
    } else if (n === 'CBC_PUSH_PROP_LITERAL_LITERAL_REFERENCE') {
      const base = litValue(lits[0]);
      const key = litValue(lits[1]);
      st.push(base); st.push(key);
      st.push(pushTemp('(' + toCode(base) + ')[' + toCode(key) + ']'));
    } else if (n === 'CBC_PUSH_PROP_THIS_LITERAL_REFERENCE') {
      const key = litValue(lits[0]);
      st.push({ kind: 'expr', code: 'this' }); st.push(key);
      st.push(pushTemp('this[' + toCode(key) + ']'));
    } else if (n === 'CBC_PUSH_IDENT_REFERENCE') {
      const idx = lits[0];
      if (idx < a.reg) {
        st.push({ kind: 'regbase', idx });
        st.push({ kind: 'expr', code: String(idx), constValue: idx });
        st.push(pushTemp('r' + idx));
      } else {
        const name = identName(idx);
        st.push({ kind: 'envbase' });
        st.push({ kind: 'expr', code: JSON.stringify(name), constValue: name });
        st.push(pushTemp('$rt.get($env, ' + JSON.stringify(name) + ', arguments)'));
      }
    }

    // ---- 声明与赋值 ----
    else if (n === 'CBC_CREATE_VAR' || n === 'CBC_CREATE_LET' || n === 'CBC_CREATE_CONST' || n === 'CBC_CREATE_LOCAL') {
      emit('$rt.create($env, ' + JSON.stringify(identName(lits[0])) + ');');
    } else if (n === 'CBC_INIT_ARG_OR_FUNC') {
      const value = litValue(lits[0]);
      initBinding(lits[1], value);
    } else if (n === 'CBC_SET_VAR_FUNC') {
      const value = litValue(lits[0]);
      setIdent(lits[1], value);
    } else if (n === 'CBC_MOV_IDENT') {
      const value = popValue();
      setIdent(lits[0], value);
    } else if (n === 'CBC_ASSIGN_SET_IDENT' || n === 'CBC_ASSIGN_SET_IDENT_PUSH_RESULT' || n === 'CBC_ASSIGN_SET_IDENT_BLOCK') {
      const value = popValue();
      setIdent(lits[0], value);
      if (n.endsWith('_PUSH_RESULT')) st.push(value);
      if (n.endsWith('_BLOCK')) blockValue = value;
    } else if (n === 'CBC_ASSIGN' || n === 'CBC_ASSIGN_PUSH_RESULT' || n === 'CBC_ASSIGN_BLOCK') {
      const value = popValue();
      const key = popValue();
      const base = popValue();
      const rhs = runtimeCode(value);
      if (base.kind === 'regbase') {
        if (key.kind !== 'expr' || typeof key.constValue !== 'number') throw new PrettyUnsupported('寄存器引用键不是常量');
        emit('r' + key.constValue + ' = ' + rhs + ';');
      } else if (base.kind === 'envbase') {
        emit('$rt.set($env, ' + toCode(key) + ', ' + rhs + ');');
      } else {
        const baseCode = (base.kind === 'obj' || base.kind === 'arr') ? ensureVar(base) : toCode(base);
        emit(baseCode + '[' + toCode(key) + '] = ' + rhs + ';');
      }
      if (n.endsWith('_PUSH_RESULT')) st.push({ kind: 'expr', code: rhs });
      if (n.endsWith('_BLOCK')) blockValue = { kind: 'expr', code: rhs };
    } else if (n === 'CBC_ASSIGN_PROP_LITERAL' || n === 'CBC_ASSIGN_PROP_LITERAL_PUSH_RESULT' || n === 'CBC_ASSIGN_PROP_LITERAL_BLOCK') {
      const value = popValue();
      const base = popValue();
      const key = litKey(lits[0]);
      setProperty(base, key, value);
      if (n.endsWith('_PUSH_RESULT')) st.push(value);
      if (n.endsWith('_BLOCK')) blockValue = value;
    } else if (n === 'CBC_ASSIGN_PROP_THIS_LITERAL' || n === 'CBC_ASSIGN_PROP_THIS_LITERAL_PUSH_RESULT' || n === 'CBC_ASSIGN_PROP_THIS_LITERAL_BLOCK') {
      const value = popValue();
      const key = litKey(lits[0]);
      emit('this[' + toCode(key) + '] = ' + runtimeCode(value) + ';');
      if (n.endsWith('_PUSH_RESULT')) st.push(value);
      if (n.endsWith('_BLOCK')) blockValue = value;
    } else if (n === 'CBC_POST_DECR' || n === 'CBC_POST_DECR_PUSH_RESULT' || n === 'CBC_POST_DECR_BLOCK') {
      const value = popValue();
      const key = popValue();
      const base = popValue();
      const old = fresh();
      emit('var ' + old + ' = +' + toCode(value) + ';');
      if (base.kind === 'regbase') {
        if (key.kind !== 'expr' || typeof key.constValue !== 'number') throw new PrettyUnsupported('寄存器引用键不是常量');
        emit('r' + key.constValue + ' = ' + old + ' - 1;');
      } else if (base.kind === 'envbase') {
        emit('$rt.set($env, ' + toCode(key) + ', ' + old + ' - 1);');
      } else {
        emit(toCode(base) + '[' + toCode(key) + '] = ' + old + ' - 1;');
      }
      if (n.endsWith('_PUSH_RESULT')) st.push({ kind: 'expr', code: old });
      if (n.endsWith('_BLOCK')) blockValue = { kind: 'expr', code: old };
    } else if (n === 'CBC_POST_DECR_IDENT' || n === 'CBC_POST_DECR_IDENT_PUSH_RESULT' || n === 'CBC_POST_DECR_IDENT_BLOCK') {
      const idx = lits[0];
      const old = fresh();
      if (idx < a.reg) {
        emit('var ' + old + ' = +r' + idx + ';');
        emit('r' + idx + ' = ' + old + ' - 1;');
      } else {
        const name = JSON.stringify(identName(idx));
        emit('var ' + old + ' = +$rt.get($env, ' + name + ', arguments);');
        emit('$rt.set($env, ' + name + ', ' + old + ' - 1);');
      }
      if (n.endsWith('_PUSH_RESULT')) st.push({ kind: 'expr', code: old });
      if (n.endsWith('_BLOCK')) blockValue = { kind: 'expr', code: old };
    } else if (n === 'CBC_POST_INCR_IDENT' || n === 'CBC_POST_INCR_IDENT_PUSH_RESULT' || n === 'CBC_POST_INCR_IDENT_BLOCK') {
      const idx = lits[0];
      const old = fresh();
      if (idx < a.reg) {
        emit('var ' + old + ' = +r' + idx + ';');
        emit('r' + idx + ' = ' + old + ' + 1;');
      } else {
        const name = JSON.stringify(identName(idx));
        emit('var ' + old + ' = +$rt.get($env, ' + name + ', arguments);');
        emit('$rt.set($env, ' + name + ', ' + old + ' + 1);');
      }
      if (n.endsWith('_PUSH_RESULT')) st.push({ kind: 'expr', code: old });
      if (n.endsWith('_BLOCK')) blockValue = { kind: 'expr', code: old };
    }

    // ---- 一元运算 ----
    else if (n === 'CBC_VOID' || n === 'CBC_VOID_LITERAL') {
      if (n === 'CBC_VOID') popValue();
      st.push({ kind: 'expr', code: 'undefined', simpleName: 'undefined', constValue: undefined });
    } else if (n === 'CBC_LOGICAL_NOT') { const v = popValue(); st.push(pushTemp('!' + toCode(v))); }
    else if (n === 'CBC_LOGICAL_NOT_LITERAL') { const v = litValue(lits[0]); st.push(pushTemp('!' + toCode(v))); }
    else if (n === 'CBC_PLUS') { const v = popValue(); st.push(pushTemp('+' + toCode(v))); }
    else if (n === 'CBC_PLUS_LITERAL') { const v = litValue(lits[0]); st.push(pushTemp('+' + toCode(v))); }
    else if (n === 'CBC_TYPEOF_IDENT') {
      const idx = lits[0];
      if (idx < a.reg) st.push(pushTemp('typeof r' + idx));
      else st.push(pushTemp('typeof $rt.get($env, ' + JSON.stringify(identName(idx)) + ', arguments)'));
    }

    // ---- 二元运算 ----
    else if (n === 'CBC_STRING_CONCAT' || n === 'CBC_EXT_STRING_CONCAT' || n === 'CBC_STRING_CONCAT_RIGHT_LITERAL' || n === 'CBC_EXT_STRING_CONCAT_RIGHT_LITERAL') {
      let left, right;
      if (n.endsWith('RIGHT_LITERAL')) { left = popValue(); right = litValue(lits[0]); }
      else { right = popValue(); left = popValue(); }
      st.push(pushTemp('String(' + toCode(left) + ') + String(' + toCode(right) + ')'));
    } else if (binaryInfo(n)) {
      const info = binaryInfo(n);
      st.push(emitBinary(info.base, info.variant, BIN_OPS[info.base], lits));
    }

    // ---- 调用与构造 ----
    else if (/^CBC_NEW[0-2]?$/.test(n)) {
      const argc = n === 'CBC_NEW' ? ins.byteArg : Number(n.slice(-1) || 0);
      const args = [];
      for (let i = 0; i < argc; i++) args.unshift(popValue());
      const fn = popValue();
      st.push(pushTemp('Reflect.construct(' + toCode(fn) + ', [' + args.map(toCode).join(', ') + '])'));
    } else if (/^CBC_CALL/.test(n)) {
      let rest = n.slice('CBC_CALL'.length);
      let argc;
      if (/^[012]/.test(rest)) { argc = Number(rest[0]); rest = rest.slice(1); }
      else argc = ins.byteArg;
      const prop = rest.startsWith('_PROP');
      if (prop) rest = rest.slice('_PROP'.length);
      let store = 'discard';
      if (rest === '_PUSH_RESULT') store = 'push';
      else if (rest === '_BLOCK') store = 'block';
      else if (rest !== '') throw new PrettyUnsupported('未知 CALL 变体 ' + n);
      const args = [];
      for (let i = 0; i < argc; i++) args.unshift(popValue());
      const fn = popValue();
      let base = null;
      if (prop) {
        popValue(); // 保留的 key，只用于赋值引用
        base = popValue();
      }
      let thisCode = 'undefined';
      if (prop) {
        if (base.kind === 'regbase' || base.kind === 'envbase') thisCode = 'undefined';
        else thisCode = toCode(base);
      }
      const callCode = toCode(fn) + '.apply(' + (prop ? '(' + thisCode + ')' : 'undefined') + ', [' + args.map(toCode).join(', ') + '])';
      if (store === 'discard') emit(callCode + ';');
      else {
        const res = pushTemp(callCode);
        if (store === 'push') st.push(res);
        else blockValue = res;
      }
    } else if (n === 'CBC_PUSH_NAMED_FUNC_EXPRESSION' || n === 'CBC_EXT_PUSH_NAMED_FUNC_EXPRESSION') {
      const target = snapshot.byOffset.get(block.off + block.rawLiteral(lits[0]));
      if (!target) throw new PrettyUnsupported('命名函数目标无效');
      st.push({ kind: 'expr', code: '$rt.named($bf_' + target.index + ', $env, ' + toCode(litValue(lits[1])) + ')' });
    }

    // ---- 返回 ----
    else if (n === 'CBC_RETURN') {
      const v = popValue();
      emit('return ' + returnCode(v) + ';');
    } else if (n === 'CBC_RETURN_WITH_BLOCK') {
      if (!blockValue) emit('return undefined;');
      else emit('return ' + returnCode(blockValue) + ';');
    } else if (n === 'CBC_RETURN_WITH_LITERAL') {
      const v = litValue(lits[0]);
      emit('return ' + returnCode(v) + ';');
    } else {
      throw new PrettyUnsupported('直线还原暂不支持操作码 ' + n);
    }
  }

  if (!stmts.some((s) => /^\s*return\b/.test(s))) emit('return undefined;');

  lines.push('// #' + block.index + ' 直线还原');
  lines.push('function $bf_' + block.index + '($parent) {');
  const params = [];
  for (let i = 0; i < a.arg; i++) params.push('$a' + i);
  lines.push('  return function $F' + block.index + '(' + params.join(', ') + ') {');
  lines.push('    var $env = $rt.env($parent);');
  for (let i = 0; i < a.reg; i++) {
    if (i < a.arg) lines.push('    var r' + i + ' = $a' + i + ';');
    else lines.push('    var r' + i + ';');
  }
  for (const s of stmts) lines.push(s);
  lines.push('  };');
  lines.push('}');
  return lines.join('\n');
}

return { renderPretty, PrettyUnsupported };
})();
const codegen = (() => {
'use strict';

const { decodeLiteralValue, reachableInstructions, BIN_OPS } = reader;
const { renderPretty, PrettyUnsupported } = pretty;

const RUNTIME = `var $rt = (function () {
  var ENVS = typeof WeakSet === 'function' ? new WeakSet() : null;
  var REG = {};
  function env(parent) { var o = Object.create(parent || null); if (ENVS) ENVS.add(o); return o; }
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function get(e, name, args) {
    for (var p = e; p; p = Object.getPrototypeOf(p)) if (own(p, name)) return p[name];
    if (name === 'arguments') return args;
    return globalThis[name];
  }
  function ref(e, name, args) {
    for (var p = e; p; p = Object.getPrototypeOf(p)) if (own(p, name)) return [p, p[name]];
    return [globalThis, globalThis[name]];
  }
  function create(e, name) { if (!own(e, name)) e[name] = undefined; }
  function init(e, name, value) { e[name] = value; }
  function set(e, name, value) {
    for (var p = e; p; p = Object.getPrototypeOf(p)) if (own(p, name)) { p[name] = value; return; }
    globalThis[name] = value;
  }
  function named(factory, parent, name) { var e = env(parent); var f = factory(e); e[name] = f; return f; }
  return { REG: REG, env: env, get: get, ref: ref, create: create, init: init, set: set, named: named };
})();`;

function jsNumber(n) {
  if (Number.isNaN(n)) return 'NaN';
  if (n === Infinity) return 'Infinity';
  if (n === -Infinity) return '-Infinity';
  if (Object.is(n, -0)) return '-0';
  return String(n);
}

function jsConst(lit) {
  if (lit.kind === 'string') return JSON.stringify(lit.value);
  if (lit.kind === 'number') return jsNumber(lit.value);
  if (lit.kind === 'simple') {
    if (lit.name === 'undefined' || lit.name === 'true' || lit.name === 'false' || lit.name === 'null') return lit.name;
    throw new Error('无法表示为 JS 常量的特殊字面量: ' + lit.name);
  }
  throw new Error('未知字面量类型: ' + JSON.stringify(lit));
}

function generate(snapshot, options = {}) {
  const { blocks, byOffset, buffer } = snapshot;
  const lines = [];
  const out = (s = '') => lines.push(s);

  for (const block of blocks) {
    if (block.decodeError) throw block.decodeError;
    block.reach = reachableInstructions(snapshot, block);
  }

  out('(function () {');
  out(RUNTIME.replace(/^/gm, '  '));
  out();

  for (const block of blocks) {
    let pretty = null;
    if (options.mode !== 'machine') {
      try {
        pretty = renderPretty(snapshot, block);
        block.mode = 'pretty';
      } catch (e) {
        if (!(e instanceof PrettyUnsupported) && !/寄存器越界|栈不足|下溢/.test(e.message || '')) throw e;
        block.prettySkipReason = e.message;
      }
    }
    if (pretty !== null) {
      out(pretty);
    } else {
      block.mode = 'machine';
      out(renderFactory(snapshot, block, options));
    }
    out();
  }

  out('  return $bf_0(null)();');
  out('})()');
  return lines.join('\n') + '\n';
}

function renderFactory(snapshot, block, options) {
  const lines = [];
  const out = (s = '') => lines.push(s);
  const a = block.args;
  let tempId = 0;
  const tmp = (prefix = '$t') => prefix + (tempId++);

  function litKind(idx) {
    if (idx < a.reg) return 'reg';
    if (idx < a.ident) return 'ident';
    if (idx < a.cnst) return 'const';
    return 'func';
  }
  function identName(idx) {
    if (idx < a.reg || idx >= a.ident) throw new Error('不是标识符索引: ' + idx);
    const raw = block.rawLiteral(idx);
    const lit = decodeLiteralValue(snapshot, raw);
    if (lit.kind !== 'string') throw new Error('标识符名字面量不是字符串: idx ' + idx);
    return lit.value;
  }
  function litExpr(idx) {
    const kind = litKind(idx);
    if (kind === 'reg') return '$r[' + idx + ']';
    if (kind === 'ident') return '$rt.get($env, ' + JSON.stringify(identName(idx)) + ', arguments)';
    if (kind === 'const') return jsConst(decodeLiteralValue(snapshot, block.rawLiteral(idx)));
    const raw = block.rawLiteral(idx);
    const targetOff = block.off + raw;
    const target = snapshot.byOffset.get(targetOff);
    if (!target) throw new Error('函数 #' + block.index + ' 的字面量函数目标无效: 0x' + targetOff.toString(16));
    return '$bf_' + target.index + '($env)';
  }
  function targetSet(idx, valueExpr) {
    if (idx < a.reg) return '$r[' + idx + '] = ' + valueExpr + ';';
    return '$rt.set($env, ' + JSON.stringify(identName(idx)) + ', ' + valueExpr + ');';
  }
  function targetInit(idx, valueExpr) {
    if (idx < a.reg) return '$r[' + idx + '] = ' + valueExpr + ';';
    return '$rt.init($env, ' + JSON.stringify(identName(idx)) + ', ' + valueExpr + ');';
  }
  function emit(code, indent = '      ') {
    if (Array.isArray(code)) code.forEach((c) => out(indent + c));
    else out(indent + code);
  }

  function binaryBase(n) {
    for (const base of Object.keys(BIN_OPS)) {
      if (n === base) return { base, variant: '' };
      if (n === base + '_RIGHT_LITERAL') return { base, variant: 'RIGHT_LITERAL' };
      if (n === base + '_TWO_LITERALS') return { base, variant: 'TWO_LITERALS' };
    }
    return null;
  }

  function emitInstruction(ins) {
    const n = ins.norm;
    const lits = ins.lits;
    const next = ins.nextRel;
    const target = ins.targetRel;

    if (n === 'CBC_NOP') return emit('$pc = ' + next + '; continue $LOOP;');

    if (n === 'CBC_PUSH_LITERAL') { emit('$S.push(' + litExpr(lits[0]) + ');'); }
    else if (n === 'CBC_PUSH_TWO_LITERALS') { emit('$S.push(' + litExpr(lits[0]) + ', ' + litExpr(lits[1]) + ');'); }
    else if (n === 'CBC_PUSH_THREE_LITERALS') { emit('$S.push(' + litExpr(lits[0]) + ', ' + litExpr(lits[1]) + ', ' + litExpr(lits[2]) + ');'); }
    else if (n === 'CBC_PUSH_THIS_LITERAL') { emit('$S.push(this, ' + litExpr(lits[0]) + ');'); }
    else if (n === 'CBC_PUSH_UNDEFINED') emit('$S.push(undefined);');
    else if (n === 'CBC_PUSH_TRUE') emit('$S.push(true);');
    else if (n === 'CBC_PUSH_FALSE') emit('$S.push(false);');
    else if (n === 'CBC_PUSH_NULL') emit('$S.push(null);');
    else if (n === 'CBC_PUSH_THIS') emit('$S.push(this);');
    else if (n === 'CBC_PUSH_NUMBER_0') emit('$S.push(0);');
    else if (n === 'CBC_PUSH_NUMBER_POS_BYTE') emit('$S.push(' + (ins.byteArg + 1) + ');');
    else if (n === 'CBC_PUSH_NUMBER_NEG_BYTE') emit('$S.push(' + (-(ins.byteArg + 1)) + ');');
    else if (n === 'CBC_EXT_PUSH_LITERAL_PUSH_NUMBER_0') emit('$S.push(' + litExpr(lits[0]) + ', 0);');
    else if (n === 'CBC_EXT_PUSH_LITERAL_PUSH_NUMBER_POS_BYTE') emit('$S.push(' + litExpr(lits[0]) + ', ' + (ins.byteArg + 1) + ');');
    else if (n === 'CBC_EXT_PUSH_LITERAL_PUSH_NUMBER_NEG_BYTE') emit('$S.push(' + litExpr(lits[0]) + ', ' + (-(ins.byteArg + 1)) + ');');
    else if (n === 'CBC_CREATE_OBJECT') emit('$S.push({});');
    else if (n === 'CBC_CREATE_ARRAY') emit('$S.push([]);');
    else if (n === 'CBC_POP') emit('$S.pop();');
    else if (n === 'CBC_POP_BLOCK') emit('$block = $S.pop();');

    // ---- 属性读取与引用三元组 ----
    else if (n === 'CBC_PUSH_PROP') {
      emit('var $k = $S.pop(), $b = $S.pop();');
      emit('$S.push($b[$k]);');
    } else if (n === 'CBC_PUSH_PROP_LITERAL') {
      emit('var $b = $S.pop(), $k = ' + litExpr(lits[0]) + ';');
      emit('$S.push($b[$k]);');
    } else if (n === 'CBC_PUSH_PROP_LITERAL_LITERAL') {
      emit('var $b = ' + litExpr(lits[0]) + ', $k = ' + litExpr(lits[1]) + ';');
      emit('$S.push($b[$k]);');
    } else if (n === 'CBC_PUSH_PROP_THIS_LITERAL') {
      emit('$S.push(this[' + litExpr(lits[0]) + ']);');
    } else if (n === 'CBC_PUSH_PROP_REFERENCE') {
      emit('var $b = $S[$S.length - 2], $k = $S[$S.length - 1];');
      emit('$S.push($b[$k]);');
    } else if (n === 'CBC_PUSH_PROP_LITERAL_REFERENCE') {
      emit('var $b = $S.pop(), $k = ' + litExpr(lits[0]) + ';');
      emit('$S.push($b, $k, $b[$k]);');
    } else if (n === 'CBC_PUSH_PROP_LITERAL_LITERAL_REFERENCE') {
      emit('var $b = ' + litExpr(lits[0]) + ', $k = ' + litExpr(lits[1]) + ';');
      emit('$S.push($b, $k, $b[$k]);');
    } else if (n === 'CBC_PUSH_PROP_THIS_LITERAL_REFERENCE') {
      emit('var $k = ' + litExpr(lits[0]) + ';');
      emit('$S.push(this, $k, this[$k]);');
    } else if (n === 'CBC_PUSH_IDENT_REFERENCE') {
      const idx = lits[0];
      if (idx < a.reg) emit('$S.push($rt.REG, ' + idx + ', $r[' + idx + ']);');
      else {
        const name = JSON.stringify(identName(idx));
        emit('var $x = $rt.ref($env, ' + name + ', arguments);');
        emit('$S.push($x[0], ' + name + ', $x[1]);');
      }
    }

    // ---- 对象、数组字面量构建 ----
    else if (n === 'CBC_SET_PROPERTY') {
      emit('var $v = $S.pop(), $k = ' + litExpr(lits[0]) + ';');
      emit('$S[$S.length - 1][$k] = $v;');
    } else if (n === 'CBC_SET_LITERAL_PROPERTY') {
      emit('$S[$S.length - 1][' + litExpr(lits[1]) + '] = ' + litExpr(lits[0]) + ';');
    } else if (n === 'CBC_ARRAY_APPEND') {
      const count = ins.byteArg;
      if (count > 0) {
        emit('var $vals = $S.splice($S.length - ' + count + ', ' + count + '), $arr = $S[$S.length - 1];');
        emit('for (var $i = 0; $i < $vals.length; $i++) $arr.push($vals[$i]);');
      }
    }

    // ---- 变量、标识符与赋值 ----
    else if (n === 'CBC_CREATE_VAR' || n === 'CBC_CREATE_LET' || n === 'CBC_CREATE_CONST' || n === 'CBC_CREATE_LOCAL') {
      emit('$rt.create($env, ' + JSON.stringify(identName(lits[0])) + ');');
    } else if (n === 'CBC_INIT_ARG_OR_FUNC') {
      emit(targetInit(lits[1], litExpr(lits[0])));
    } else if (n === 'CBC_SET_VAR_FUNC') {
      emit(targetSet(lits[1], litExpr(lits[0])));
    } else if (n === 'CBC_MOV_IDENT') {
      emit('var $v = $S.pop();');
      emit(targetSet(lits[0], '$v'));
    } else if (n === 'CBC_ASSIGN_SET_IDENT' || n === 'CBC_ASSIGN_SET_IDENT_PUSH_RESULT' || n === 'CBC_ASSIGN_SET_IDENT_BLOCK') {
      emit('var $v = $S.pop();');
      emit(targetSet(lits[0], '$v'));
      if (n.endsWith('_PUSH_RESULT')) emit('$S.push($v);');
      if (n.endsWith('_BLOCK')) emit('$block = $v;');
    } else if (n === 'CBC_ASSIGN' || n === 'CBC_ASSIGN_PUSH_RESULT' || n === 'CBC_ASSIGN_BLOCK') {
      emit('var $v = $S.pop(), $k = $S.pop(), $b = $S.pop();');
      emit('if ($b === $rt.REG) $r[$k] = $v; else $b[$k] = $v;');
      if (n.endsWith('_PUSH_RESULT')) emit('$S.push($v);');
      if (n.endsWith('_BLOCK')) emit('$block = $v;');
    } else if (n === 'CBC_ASSIGN_PROP_LITERAL' || n === 'CBC_ASSIGN_PROP_LITERAL_PUSH_RESULT' || n === 'CBC_ASSIGN_PROP_LITERAL_BLOCK') {
      emit('var $v = $S.pop(), $b = $S.pop(), $k = ' + litExpr(lits[0]) + ';');
      emit('$b[$k] = $v;');
      if (n.endsWith('_PUSH_RESULT')) emit('$S.push($v);');
      if (n.endsWith('_BLOCK')) emit('$block = $v;');
    } else if (n === 'CBC_ASSIGN_PROP_THIS_LITERAL' || n === 'CBC_ASSIGN_PROP_THIS_LITERAL_PUSH_RESULT' || n === 'CBC_ASSIGN_PROP_THIS_LITERAL_BLOCK') {
      emit('var $v = $S.pop(), $k = ' + litExpr(lits[0]) + ';');
      emit('this[$k] = $v;');
      if (n.endsWith('_PUSH_RESULT')) emit('$S.push($v);');
      if (n.endsWith('_BLOCK')) emit('$block = $v;');
    } else if (n === 'CBC_POST_DECR' || n === 'CBC_POST_DECR_PUSH_RESULT' || n === 'CBC_POST_DECR_BLOCK') {
      emit('var $v = $S.pop(), $k = $S.pop(), $b = $S.pop(), $old = $v--;');
      emit('if ($b === $rt.REG) $r[$k] = $v; else $b[$k] = $v;');
      if (n.endsWith('_PUSH_RESULT')) emit('$S.push($old);');
      if (n.endsWith('_BLOCK')) emit('$block = $old;');
    } else if (n === 'CBC_POST_DECR_IDENT' || n === 'CBC_POST_DECR_IDENT_PUSH_RESULT' || n === 'CBC_POST_DECR_IDENT_BLOCK') {
      const idx = lits[0];
      emit('var $old = ' + (idx < a.reg ? '$r[' + idx + ']' : '$rt.get($env, ' + JSON.stringify(identName(idx)) + ', arguments)') + ';');
      emit('var $new = +$old - 1;');
      emit(targetSet(idx, '$new'));
      if (n.endsWith('_PUSH_RESULT')) emit('$S.push($old);');
      if (n.endsWith('_BLOCK')) emit('$block = $old;');
    } else if (n === 'CBC_POST_INCR_IDENT' || n === 'CBC_POST_INCR_IDENT_PUSH_RESULT' || n === 'CBC_POST_INCR_IDENT_BLOCK') {
      const idx = lits[0];
      emit('var $old = ' + (idx < a.reg ? '$r[' + idx + ']' : '$rt.get($env, ' + JSON.stringify(identName(idx)) + ', arguments)') + ';');
      emit('var $new = +$old + 1;');
      emit(targetSet(idx, '$new'));
      if (n.endsWith('_PUSH_RESULT')) emit('$S.push($old);');
      if (n.endsWith('_BLOCK')) emit('$block = $old;');
    }

    // ---- 一元运算 ----
    else if (n === 'CBC_VOID' || n === 'CBC_VOID_LITERAL') {
      if (n === 'CBC_VOID') emit('$S.pop();');
      emit('$S.push(undefined);');
    } else if (n === 'CBC_LOGICAL_NOT') {
      emit('$S.push(!$S.pop());');
    } else if (n === 'CBC_LOGICAL_NOT_LITERAL') {
      emit('$S.push(!' + litExpr(lits[0]) + ');');
    } else if (n === 'CBC_PLUS') {
      emit('$S.push(+$S.pop());');
    } else if (n === 'CBC_PLUS_LITERAL') {
      emit('$S.push(+' + litExpr(lits[0]) + ');');
    } else if (n === 'CBC_TYPEOF_IDENT') {
      const idx = lits[0];
      if (idx < a.reg) emit('$S.push(typeof $r[' + idx + ']);');
      else emit('$S.push(typeof $rt.get($env, ' + JSON.stringify(identName(idx)) + ', arguments));');
    }

    // ---- 算术、比较、位运算 ----
    else if (n === 'CBC_STRING_CONCAT' || n === 'CBC_EXT_STRING_CONCAT_RIGHT_LITERAL' || n === 'CBC_EXT_STRING_CONCAT' || n === 'CBC_STRING_CONCAT_RIGHT_LITERAL') {
      const op = binaryBase(n === 'CBC_STRING_CONCAT_RIGHT_LITERAL' ? 'CBC_EXT_STRING_CONCAT_RIGHT_LITERAL' : n);
      if (n === 'CBC_STRING_CONCAT' || n === 'CBC_EXT_STRING_CONCAT') {
        emit('var $right = $S.pop(), $left = $S.pop();');
        emit('$S.push(String($left) + String($right));');
      } else {
        emit('var $left = $S.pop(), $right = ' + litExpr(lits[0]) + ';');
        emit('$S.push(String($left) + String($right));');
      }
    } else if (binaryBase(n)) {
      const { base, variant } = binaryBase(n);
      const op = BIN_OPS[base];
      if (variant === '') {
        emit('var $right = $S.pop(), $left = $S.pop();');
        emit('$S.push($left ' + op + ' $right);');
      } else if (variant === 'RIGHT_LITERAL') {
        emit('var $left = $S.pop(), $right = ' + litExpr(lits[0]) + ';');
        emit('$S.push($left ' + op + ' $right);');
      } else {
        emit('var $left = ' + litExpr(lits[0]) + ', $right = ' + litExpr(lits[1]) + ';');
        emit('$S.push($left ' + op + ' $right);');
      }
    }

    // ---- 调用与构造 ----
    else if (/^CBC_NEW[0-2]?$/.test(n)) {
      const argc = n === 'CBC_NEW' ? ins.byteArg : Number(n.slice(-1) || 0);
      if (argc > 0) {
        emit('var $args = $S.slice($S.length - ' + argc + ');');
        emit('$S.length -= ' + argc + ';');
      } else emit('var $args = [];');
      emit('var $fn = $S.pop();');
      emit('$S.push(Reflect.construct($fn, $args));');
    } else if (/^CBC_CALL/.test(n)) {
      emitCall(ins);
    } else if (n === 'CBC_PUSH_NAMED_FUNC_EXPRESSION' || n === 'CBC_EXT_PUSH_NAMED_FUNC_EXPRESSION') {
      // VM 顺序：第一个字面量是函数，第二个字面量是函数名
      const raw = block.rawLiteral(lits[0]);
      const target = snapshot.byOffset.get(block.off + raw);
      if (!target) throw new Error('命名函数字面量目标无效');
      emit('$S.push($rt.named($bf_' + target.index + ', $env, ' + litExpr(lits[1]) + '));');
    }

    // ---- 跳转与返回 ----
    else if (n === 'CBC_JUMP_FORWARD' || n === 'CBC_JUMP_BACKWARD') {
      emit('$pc = ' + target + '; continue $LOOP;');
      return;
    } else if (n === 'CBC_BRANCH_IF_FALSE_FORWARD' || n === 'CBC_BRANCH_IF_FALSE_BACKWARD') {
      emit('var $c = $S.pop();');
      emit('$pc = ($c ? ' + next + ' : ' + target + '); // 假跳转');
      emit('continue $LOOP;');
      return;
    } else if (n === 'CBC_BRANCH_IF_TRUE_FORWARD' || n === 'CBC_BRANCH_IF_TRUE_BACKWARD') {
      emit('var $c = $S.pop();');
      emit('$pc = ($c ? ' + target + ' : ' + next + '); // 真跳转');
      emit('continue $LOOP;');
      return;
    } else if (n === 'CBC_BRANCH_IF_STRICT_EQUAL') {
      emit('var $case = $S.pop();');
      emit('if ($S[$S.length - 1] === $case) { $S.pop(); $pc = ' + target + '; } else { $pc = ' + next + '; }');
      emit('continue $LOOP;');
      return;
    } else if (n === 'CBC_BRANCH_IF_LOGICAL_TRUE' || n === 'CBC_BRANCH_IF_LOGICAL_FALSE') {
      emit('var $c = $S.pop();');
      const test = n === 'CBC_BRANCH_IF_LOGICAL_TRUE' ? '$c' : '!$c';
      emit('if (' + test + ') { $S.push($c); $pc = ' + target + '; } else { $pc = ' + next + '; }');
      emit('continue $LOOP;');
      return;
    } else if (n === 'CBC_RETURN') {
      emit('return $S.pop();');
      return;
    } else if (n === 'CBC_RETURN_WITH_BLOCK') {
      emit('return $block;');
      return;
    } else if (n === 'CBC_RETURN_WITH_LITERAL') {
      emit('return ' + litExpr(lits[0]) + ';');
      return;
    } else if (n === 'CBC_THROW') {
      emit('throw $S.pop();');
      return;
    }
    else {
      throw new Error('函数 #' + block.index + ' 偏移 ' + ins.rel + ' 的操作码尚未支持: ' + n + ' (' + ins.name + ')');
    }

    emit('$pc = ' + next + '; continue $LOOP;');
  }

  function emitCall(ins) {
    // 只要参数还在栈上，先取出来再一次性删掉
    const n = ins.norm;
    let rest = n.slice('CBC_CALL'.length);
    let argc;
    if (/^[012]/.test(rest)) { argc = Number(rest[0]); rest = rest.slice(1); }
    else argc = ins.byteArg;
    const prop = rest.startsWith('_PROP');
    if (prop) rest = rest.slice('_PROP'.length);
    let store = 'discard';
    if (rest === '_PUSH_RESULT') store = 'push';
    else if (rest === '_BLOCK') store = 'block';
    else if (rest !== '') throw new Error('未知 CALL 变体: ' + n);
    if (argc > 0) {
      emit('var $args = $S.slice($S.length - ' + argc + ');');
      emit('$S.length -= ' + argc + ';');
    } else emit('var $args = [];');
    if (prop) {
      emit('var $fn = $S.pop(), $key = $S.pop(), $base = $S.pop();');
      emit('var $res = $fn.apply($base, $args);');
    } else {
      emit('var $fn = $S.pop();');
      emit('var $res = $fn.apply(undefined, $args);');
    }
    if (store === 'push') emit('$S.push($res);');
    else if (store === 'block') emit('$block = $res;');
  }

  out('function $bf_' + block.index + '($parent) {');
  const params = [];
  for (let i = 0; i < a.arg; i++) params.push('$a' + i);
  out('  return function $F' + block.index + '(' + params.join(', ') + ') {');
  out('    var $env = $rt.env($parent);');
  out('    var $r = [];');
  for (let i = 0; i < a.arg; i++) out('    $r[' + i + '] = $a' + i + ';');
  for (let i = a.arg; i < a.reg; i++) out('    $r[' + i + '] = undefined;');
  out('    var $S = [];');
  out('    var $block;');
  out('    var $pc = 0;');
  out('    $LOOP: while (true) {');
  out('      switch ($pc) {');
  for (const ins of block.reach) {
    out('        case ' + ins.rel + ': // ' + ins.name + ' ' + (ins.lits.length ? 'lits=' + ins.lits.join(',') : '') + (ins.byteArg != null ? ' byte=' + ins.byteArg : '') + (ins.targetRel != null ? ' -> ' + ins.targetRel : ''));
    emitInstruction(ins);
  }
  out('        default: return undefined;');
  out('      }');
  out('    }');
  out('  };');
  out('}');
  return lines.join('\n');
}

return { generate, RUNTIME };
})();
return { convert: (bytes, options) => codegen.generate(reader.parseSnapshot(bytes), options) };
})();
