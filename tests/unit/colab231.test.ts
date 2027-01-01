import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const NB_PATH = 'tools/art/k3d/colab/trellis2_231.ipynb';
const EXPECTED_TARGETS = [
  { id: 'knight_f_head', inFile: 'knight_f_head_in.png', dec: 100000, tex: 1024, branch: 'xfer/knight-f-head' },
  { id: 'lord_f_head', inFile: 'lord_f_head_in.png', dec: 100000, tex: 1024, branch: 'xfer/lord-f-head' },
  { id: 'archer_m_body', inFile: 'archer_m_body_in.png', dec: 150000, tex: 2048, branch: 'xfer/archer-m-body' },
  { id: 'archer_m_head', inFile: 'archer_m_head_in.png', dec: 100000, tex: 1024, branch: 'xfer/archer-m-head' },
  { id: 'mage_m_body', inFile: 'mage_m_body_in.png', dec: 150000, tex: 2048, branch: 'xfer/mage-m-body' },
  { id: 'mage_m_head', inFile: 'mage_m_head_in.png', dec: 100000, tex: 1024, branch: 'xfer/mage-m-head' },
];

type NbCell = {
  cell_type: 'markdown' | 'code';
  metadata?: { cellView?: string };
  source: string | string[];
  execution_count?: number | null;
  outputs?: unknown[];
};

type Notebook = {
  nbformat: number;
  metadata: {
    accelerator?: string;
    colab?: { gpuType?: string };
  };
  cells: NbCell[];
};

function cellText(c: NbCell): string {
  return Array.isArray(c.source) ? c.source.join('') : c.source;
}

test('231 Colab TRELLIS.2 1버튼 폼 노트북 구조·보안·설정 점검', () => {
  const raw = fs.readFileSync(NB_PATH, 'utf8');
  const nb = JSON.parse(raw) as Notebook;

  assert.equal(nb.nbformat, 4);
  assert.equal(nb.metadata.accelerator, 'GPU');
  assert.equal(nb.metadata.colab?.gpuType, 'L4');

  const codeCells = nb.cells.filter((c) => c.cell_type === 'code');
  assert.equal(codeCells.length, 1, 'code cell must be a single 1-button form cell');
  const formCell = codeCells[0];
  assert.equal(formCell.metadata?.cellView, 'form');
  assert.equal(formCell.execution_count, null);
  assert.deepEqual(formCell.outputs, []);

  const formSrc = cellText(formCell);
  assert.match(formSrc, /display-mode:\s*"form"/);
  assert.match(formSrc, /작업\s*=\s*"얼굴 4종 \(여자 기사·군주, 남자 엘프·마법사\)"/);
  assert.match(formSrc, /끝나면_GPU_자동해제\s*=\s*True/);

  const allText = nb.cells.map(cellText).join('\n');
  assert.doesNotMatch(allText, /hf_[A-Za-z0-9]{16,}/);
  assert.doesNotMatch(allText, /ghp_[A-Za-z0-9]{16,}/);
  assert.doesNotMatch(allText, /github_pat_[A-Za-z0-9_]{16,}/);
  assert.doesNotMatch(allText, /claude|gemini|gpt-|antigravity/i);

  assert.match(allText, /microsoft\/TRELLIS\.2-4B/);
  assert.match(allText, /facebook\/dinov3-vitl16-pretrain-lvd1689m/);
  assert.doesNotMatch(allText, /RMBG-2\.0/);
  assert.match(allText, /preprocess_image\s*=\s*False/);
  assert.match(allText, /_br\s*=\s*spec\["xfer_branch"\]/);
  assert.match(allText, /assert\s+_br\.startswith\("xfer\/"\)\s+and\s+_br\s+not\s+in\s+\("main",\s*"xfer\/glb"\)/);

  for (const t of EXPECTED_TARGETS) {
    assert.ok(allText.includes(`"${t.id}"`), `missing target ${t.id}`);
    assert.ok(allText.includes(`"${t.inFile}"`), `missing input ${t.inFile}`);
    assert.ok(allText.includes(`"${t.branch}"`), `missing branch ${t.branch}`);
    assert.ok(allText.includes(`"dec": ${t.dec}`), `missing dec ${t.dec} for ${t.id}`);
    assert.ok(allText.includes(`"tex": ${t.tex}`), `missing tex ${t.tex} for ${t.id}`);
    const inputPath = path.join('tools/art/k3d/concept', t.inFile);
    assert.ok(fs.existsSync(inputPath), `missing concept file ${inputPath}`);
  }
});
