// Run with node --experimental-strip-types --test tests/highlights.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import {
  addRange, cleanText, editText, markedText, phrasesOf, rangesOf, validRanges
} from "../lib/highlights.ts";

const select = (record, phrase, from=0) => {
  const start=record.text.indexOf(phrase,from);
  assert.notEqual(start,-1);
  return addRange(record,start,start+phrase.length);
};

test("legacy highlights survive adding a second phrase, including literal punctuation",()=>{
  const old={text:"A+B and [C] and a+b",highlight:"A+B"};
  const edited=select(old,"[C]");
  assert.deepEqual(phrasesOf(edited),["A+B","[C]","a+b"]);
  assert.deepEqual(phrasesOf(old),["A+B","a+b"]);
});

test("selections keep document order and repeated words are independent",()=>{
  const record=markedText("one two one",[]);
  const last=select(record,"one",4);
  assert.deepEqual(rangesOf(last),[[8,11]]);
  const both=select(last,"one");
  assert.deepEqual(rangesOf(both),[[0,3],[8,11]]);
  assert.deepEqual(select(both,"one"),both);
  assert.deepEqual(markedText(record.text,rangesOf(both).slice(1)),last);
  assert.deepEqual(phrasesOf(markedText(record.text,[])),[]);
});

test("ignore empty selections, merge overlaps, and keep adjacent ranges separate",()=>{
  const row=markedText(" abcdef ",[]);
  assert.equal(addRange(row,0,1),null);
  const two=select(select(row," ab"),"cdef ");
  assert.deepEqual(phrasesOf(two),["ab","cdef"]);
  assert.deepEqual(phrasesOf(select(two,"bc")),["abcdef"]);
  assert.deepEqual(phrasesOf(two),["ab","cdef"]);
});

test("edits before, between and over marked words track the intended offsets",()=>{
  const orig=markedText("one two three",[[0,3],[8,13]]);
  const shifted=editText(orig,"🙂 one two three",3);
  const inserted=editText(shifted,"🙂 one two new three",15);
  assert.deepEqual(phrasesOf(inserted),["one","three"]);
  const removed=editText(inserted,"🙂 two new three",3);
  assert.deepEqual(phrasesOf(removed),["three"]);
  assert.deepEqual(phrasesOf(editText(removed,"",0)),[]);
});

test("line cleanup and trimming retain exact positions across Chinese and English",()=>{
  const raw=markedText("  文\n本 A-\nBC: read\n  more  ",[]);
  const row=select(select(select(raw,"文\n本"),"A-\nBC"),"read\n  more");
  const cleaned=cleanText(cleanText(row,true));
  assert.equal(cleaned.text,"文本 ABC: read more");
  assert.deepEqual(phrasesOf(cleaned),["文本","ABC","read more"]);
  assert.ok(validRanges(cleaned.text,cleaned.highlights));
});

test("reject malformed, overlapping and out-of-bounds offsets in backups",()=>{
  const text="a b";
  assert.ok(validRanges(text,[[0,1],[2,3]]));
  for(const range of [null,{},[1],[[0,1.5]],[[0,4]],[[1,2]],[[2,1]],[[0,3],[2,3]],[[2,3],[0,1]]]){
    assert.equal(validRanges(text,range),false);
  }
});
