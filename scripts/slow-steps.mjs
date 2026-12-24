import { appendFileSync } from 'node:fs';
import { basename } from 'node:path';

export default class SlowSteps {
  steps = [];

  onStepEnd(test, _result, step) {
    if (step.category !== 'pw:api' && step.category !== 'expect') return;
    const { file, line } = step.location ?? test.location;
    const label = `[${test.parent.project().name}] ${basename(file)}:${line} · ${step.title} · ${test.title}`;
    this.steps.push({ ms: step.duration, label: label.replace(/\s+/g, ' ') });
  }

  onEnd() {
    if (!this.steps.length) return;
    const rows = this.steps
      .sort((a, b) => b.ms - a.ms)
      .slice(0, 5)
      .map(({ ms, label }) => `    ${ms} ms  ${label}`);
    const summary = `### Slowest browser steps\n\n${rows.join('\n')}\n`;
    console.log(summary);
    if (process.env.GITHUB_STEP_SUMMARY)
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  }
}
