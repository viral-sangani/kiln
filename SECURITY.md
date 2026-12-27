# Security

Please report a vulnerability privately, through GitHub: on the repository's **Security** tab, choose **Report a vulnerability** ([direct link](https://github.com/viral-sangani/kiln/security/advisories/new)). Don't open a public issue for it.

Say what is affected (a component, the `kiln` CLI, the install command, the site), how to reproduce it, and what it lets someone do. You will get an answer within a week, and credit in the advisory if you want it.

Fixes go into the newest release only. Kiln is young and has no long-lived release lines yet.

Kiln's components run in your users' browsers, and its CLI runs in your projects and your agents' shells, so both count: a component that renders untrusted text as HTML, or a CLI command that reads or writes outside the project, is a vulnerability.
