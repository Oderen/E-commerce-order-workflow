# AI usage description

I am using Claude Code as AI assistant. Also, I am running AI agent inside docker container in order to explicitly define context for the agent.

At the beginning, I got acquainted with the task requirements by myself, understood the approximate scope of work, and started planning the development.

Firstly, I set up Claude settings at `.claude` and added `CLAUDE.md` via the `/init` command to create a sub-agent development pipeline. It contains various hooks, limitations and rules for the main Claude agent and sub-agents. The agent pipeline is built in the following way: architector sub-agent writes a feature implementation plan (by making research) --> I review/discuss the plan and approve it --> coder writes code according to the plan --> reviewer checks if the code is written correctly and gives back a report --> I review the report and the code and approve or make corrections to the code.

Also, I parsed the assignment from `.pdf` to `.md` format ([link](docs/task.md)) in order for Claude to better read and understand the task context.

Secondly, by using AI I added initial project setup (initial application code on backend and frontend, metrics, logging, error-handling, Docker files, etc.).

Thirdly, when the setup was done, I started to implement business requirements point-by-point (7.1-7.5) and break these points into smaller chunks when needed for better tracking of AI generation. Mainly, I was using the sub-agent workflow. However, when the feature is relatively simple I can write code with the main Claude agent and bypass the sub-agent pipeline as it is faster and meets the same quality.

During the development, I kept in mind the mental map of the code in order to understand what AI does.
