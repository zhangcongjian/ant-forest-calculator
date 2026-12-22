// 蚂蚁森林翻倍卡优化(严格规则:不同倍数才能替换/接替,同倍数只能等用完再激活)
// 记忆化递归,找最大化总天数,且最终停在2x

const thresholds = { '1.1': 770, '1.5': 162, '2.0': 45 };
const cardDays = { '1.5': 3, '2.0': 7 };

// dp(m, r, n15, n2): 从当前状态出发,最终停在2x的最大天数
function dp(m, r, n15, n2, memo) {
  if (n15 === 0 && n2 === 0) {
    return (m === '2.0') ? r : -Infinity;
  }
  const key = `${m}_${r}_${n15}_${n2}`;
  if (memo.has(key)) return memo.get(key);

  let best = -Infinity;

  // 操作1: 替换到1.5x (必须 m != '1.5' 且 n15 > 0)
  if (m !== '1.5' && n15 > 0) {
    const wait = Math.max(0, r - thresholds[m]);
    const r2 = Math.min(r, thresholds[m]);
    const newR = Math.round(r2 * (parseFloat(m) - 1) / (1.5 - 1)) + 3;
    const sub = dp('1.5', newR, n15 - 1, n2, memo);
    if (sub > -Infinity) { best = Math.max(best, wait + sub); }
  }

  // 操作2: 替换到2x (必须 m != '2.0' 且 n2 > 0)
  if (m !== '2.0' && n2 > 0) {
    const wait = Math.max(0, r - thresholds[m]);
    const r2 = Math.min(r, thresholds[m]);
    const newR = Math.round(r2 * (parseFloat(m) - 1) / (2.0 - 1)) + 7;
    const sub = dp('2.0', newR, n15, n2 - 1, memo);
    if (sub > -Infinity) { best = Math.max(best, wait + sub); }
  }

  // 操作3: 等用完(r天),激活1.5x (n15 > 0,任意m)
  if (n15 > 0) {
    const sub = dp('1.5', 3, n15 - 1, n2, memo);
    if (sub > -Infinity) { best = Math.max(best, r + sub); }
  }

  // 操作4: 等用完(r天),激活2x (n2 > 0,任意m)
  if (n2 > 0) {
    const sub = dp('2.0', 7, n15, n2 - 1, memo);
    if (sub > -Infinity) { best = Math.max(best, r + sub); }
  }

  memo.set(key, best);
  return best;
}

// dpAny: 不限制最终倍数,最大化总天数
function dpAny(m, r, n15, n2, memo) {
  if (n15 === 0 && n2 === 0) {
    return r;
  }
  const key = `any_${m}_${r}_${n15}_${n2}`;
  if (memo.has(key)) return memo.get(key);

  let best = -Infinity;

  if (m !== '1.5' && n15 > 0) {
    const wait = Math.max(0, r - thresholds[m]);
    const r2 = Math.min(r, thresholds[m]);
    const newR = Math.round(r2 * (parseFloat(m) - 1) / (1.5 - 1)) + 3;
    best = Math.max(best, wait + dpAny('1.5', newR, n15 - 1, n2, memo));
  }
  if (m !== '2.0' && n2 > 0) {
    const wait = Math.max(0, r - thresholds[m]);
    const r2 = Math.min(r, thresholds[m]);
    const newR = Math.round(r2 * (parseFloat(m) - 1) / (2.0 - 1)) + 7;
    best = Math.max(best, wait + dpAny('2.0', newR, n15, n2 - 1, memo));
  }
  if (n15 > 0) { best = Math.max(best, r + dpAny('1.5', 3, n15 - 1, n2, memo)); }
  if (n2 > 0) { best = Math.max(best, r + dpAny('2.0', 7, n15, n2 - 1, memo)); }

  memo.set(key, best);
  return best;
}

// 回溯路径(最终停在2x)
function trace(m, r, n15, n2, memo) {
  const ops = [];
  while (n15 > 0 || n2 > 0) {
    let bestOp = null;
    let bestDays = -Infinity;
    const target = memo.get(`${m}_${r}_${n15}_${n2}`);

    // 操作1
    if (m !== '1.5' && n15 > 0) {
      const wait = Math.max(0, r - thresholds[m]);
      const r2 = Math.min(r, thresholds[m]);
      const newR = Math.round(r2 * (parseFloat(m) - 1) / (1.5 - 1)) + 3;
      const sub = dp('1.5', newR, n15 - 1, n2, memo);
      if (wait + sub === target && wait + sub > bestDays) {
        bestDays = wait + sub;
        bestOp = { type: 'replace', to: '1.5x', wait, oldR: r, r2, newR, nm: '1.5', nr: newR, nn15: n15-1, nn2: n2 };
      }
    }
    // 操作2
    if (m !== '2.0' && n2 > 0) {
      const wait = Math.max(0, r - thresholds[m]);
      const r2 = Math.min(r, thresholds[m]);
      const newR = Math.round(r2 * (parseFloat(m) - 1) / (2.0 - 1)) + 7;
      const sub = dp('2.0', newR, n15, n2 - 1, memo);
      if (wait + sub === target && wait + sub > bestDays) {
        bestDays = wait + sub;
        bestOp = { type: 'replace', to: '2x', wait, oldR: r, r2, newR, nm: '2.0', nr: newR, nn15: n15, nn2: n2-1 };
      }
    }
    // 操作3
    if (n15 > 0) {
      const sub = dp('1.5', 3, n15 - 1, n2, memo);
      if (r + sub === target && r + sub > bestDays) {
        bestDays = r + sub;
        bestOp = { type: 'activate', to: '1.5x', usedUp: r, nm: '1.5', nr: 3, nn15: n15-1, nn2: n2 };
      }
    }
    // 操作4
    if (n2 > 0) {
      const sub = dp('2.0', 7, n15, n2 - 1, memo);
      if (r + sub === target && r + sub > bestDays) {
        bestDays = r + sub;
        bestOp = { type: 'activate', to: '2x', usedUp: r, nm: '2.0', nr: 7, nn15: n15, nn2: n2-1 };
      }
    }
    if (!bestOp) break;
    ops.push(bestOp);
    m = bestOp.nm; r = bestOp.nr; n15 = bestOp.nn15; n2 = bestOp.nn2;
  }
  return ops;
}

const memo2x = new Map();
const memoAny = new Map();

// 最终停在2x
const result2x = dp('1.1', 770, 10, 6, memo2x);
console.log('=== 最终停在2x的最大总天数 ===');
console.log(`总天数: ${result2x} 天`);

if (result2x > -Infinity) {
  const ops = trace('1.1', 770, 10, 6, memo2x);
  console.log(`操作步骤(${ops.length}步):`);
  let cumDays = 0;
  let curM = '1.1x', curR = 770;
  let used15 = 0, used2 = 0;
  for (let i = 0; i < ops.length; i++) {
    const op = ops[i];
    if (op.type === 'replace') {
      if (op.wait > 0) {
        console.log(`  [${i+1}] 等待 ${op.wait} 天 (${curM} 剩余 ${curR}→${op.r2})`);
        cumDays += op.wait;
      }
      console.log(`  [${i+1}] 替换 ${curM} → ${op.to}: 剩余${op.r2}天 折算${Math.round(op.r2 * (parseFloat(curM) - 1) / (parseFloat(op.to.replace('x','')) - 1))}天 + 新卡${op.to==='1.5x'?3:7}天 = ${op.newR}天`);
      if (op.to === '1.5x') used15++; else used2++;
      curM = op.to; curR = op.newR;
    } else {
      console.log(`  [${i+1}] 等用完 ${curR}天 (${curM}) → 激活 ${op.to} (${op.to==='1.5x'?3:7}天)`);
      cumDays += curR;
      if (op.to === '1.5x') used15++; else used2++;
      curM = op.to; curR = op.to === '1.5x' ? 3 : 7;
    }
  }
  cumDays += curR;
  console.log(`  最后: ${curM} 用完 ${curR} 天`);
  console.log(`累计总天数: ${cumDays}`);
  console.log(`用卡: ${used15}张1.5x, ${used2}张2x (剩余${10-used15}张1.5x, ${6-used2}张2x)`);
}

// 不限最终倍数
const resultAny = dpAny('1.1', 770, 10, 6, memoAny);
console.log('');
console.log('=== 不限最终倍数的最大总天数 ===');
console.log(`总天数: ${resultAny} 天`);

console.log('');
console.log('=== 对比 ===');
console.log(`最终停在2x: ${result2x} 天`);
console.log(`不限最终倍数: ${resultAny} 天`);
console.log(`不替换(顺序用): ${770 + 30 + 42} = ${842} 天`);
