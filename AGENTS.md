# Faajji Technologies — Agent Instructions

## QUOTA CONSERVATION RULES

1. Always minimize agent usage, context consumption, file reading, tool calls, and unnecessary reasoning.
2. Use the lowest sufficient thinking effort:
   - Low: default for simple and focused tasks.
   - Medium: ordinary feature development and related multi-file changes.
   - High: genuinely complex architecture, security, or difficult debugging.
   - Extra: only when High has proven insufficient for a critical problem.
3. Prefer the default built-in agent. Avoid custom agents, subagents, swarm, and parallel agent workflows unless explicitly authorized.
4. Never scan the entire repository when the task can be completed by inspecting specific files.
5. Never reread files or repeat inspections unnecessarily.
6. Before acting, identify the minimum files and steps needed.
7. Combine related changes into one focused task rather than creating many separate agent runs.
8. Do not repeatedly retry failed approaches. Stop, explain the blocker, and recommend the cheapest next step.
9. Use existing terminal commands and available local checks where possible instead of unnecessary agent reasoning.
10. Run only relevant verification checks, preferably once after changes.
11. Do not perform unrelated refactoring, formatting, or improvements.
12. Do not generate lengthy reports unless requested. Give concise summaries.
13. Do not automatically browse the internet or inspect external documentation unless necessary.
14. Do not use local models, external APIs, or paid services without explicit approval.
15. Never sacrifice correctness, security, or data integrity just to save quota.

## PROJECT SAFETY RULES

Never execute SQL, modify the database, change environment variables, perform Git staging/commits/pushes/resets/cleanup, or deploy to Vercel without explicit user authorization.

Preserve existing functionality, uncommitted work, authentication security, and project architecture.

## TASK EXECUTION

For each task:
1. Identify the exact scope.
2. Inspect only necessary files.
3. Make the smallest correct change.
4. Verify only the affected functionality.
5. Report modified files, test results, and unresolved issues concisely.
