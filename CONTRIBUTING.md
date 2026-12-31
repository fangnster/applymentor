# Contributing to ApplyMentor Community Edition

[Project overview](README.md) · [中文首页](README.zh-CN.md) · [Testing and packaging](docs/launch.md)

This is a source archive. Reports and patches can help other readers, but reviews and new releases are not scheduled.

Start with a small reproducible issue or one library entry. Use invented examples throughout. Remove names, contact details, identifiers, private links, local paths, tracking parameters and metadata. Never upload resumes, screenshots of real sessions or copied recruiter conversations. See [security guidance](SECURITY.md) for sensitive reports.

## Contributing without public attribution

Public issues, pull requests and commits can expose account and author metadata. For an unattributed suggestion, first arrange a private relay with a trusted contributor. Give them only sanitized plain text, permission to publish under MIT and a request to omit attribution. The relay should retype or copy only approved text into a fresh contribution and check its metadata. This reduces public exposure. It cannot guarantee anonymity to the relay or platform. If no safe channel exists, keep the suggestion private.

## Review checklist

- Write original material you can license under MIT. Link to the publisher, note review date and access caveats, and avoid copying listings. Follow the [library schema](docs/resources.md).
- Keep each change focused. Include rationale, expected behavior, verification results and any remaining uncertainty. Use bilingual wording where possible.
- Run the [project checks](docs/launch.md). For library changes also run `python3 -m unittest discover -s tests -p test_library.py`. Review rendered text, links and counts. Update the changelog.
- By submitting, you agree to distribute your original contribution under the repository MIT license.

## Turning stories into shared guidance

Keep the `[Experience]` title prefix to appear in the opt-in feed. Public stories express individual experiences. A reaction measures interest. It does not establish a hiring outcome.

When a method recurs, ask for contrasting examples and conditions where it failed. With permission, write an original bilingual exercise using fictional details. Record the role type, constraints, date, source permission and how a reader can test it. Review it like a library change. Link back only with consent. Invite corrections in the original thread. Remove outdated advice or narrow its scope when evidence changes. Never import posts into applicant profiles, model prompts or ranking rules automatically.
