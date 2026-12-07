# Contributing to ApplyTrellis

Start with a small reproducible issue or one library entry. Use invented examples throughout. Remove names, contact details, identifiers, private links, local paths, tracking parameters and metadata. Never upload resumes, screenshots of real sessions or copied recruiter conversations. See [security guidance](SECURITY.md) for sensitive reports.

## Contributing without public attribution

Public issues, pull requests and commits can expose account and author metadata. For an unattributed suggestion, first arrange a private relay with a trusted contributor. Give them only sanitized plain text, permission to publish under MIT and a request to omit attribution. The relay should retype or copy only approved text into a fresh contribution and check its metadata. This reduces public exposure. It cannot guarantee anonymity to the relay or platform. If no safe channel exists, keep the suggestion private.

## Review checklist

- Write original material you can license under MIT. Link to the publisher, note review date and access caveats, and avoid copying listings. Follow the [library schema](docs/resources.md).
- Keep each change focused. Include rationale, expected behavior, verification results and any remaining uncertainty. Use bilingual wording where possible.
- Run the project checks described in the README. For library changes also run `python3 -m unittest discover -s tests -p test_library.py`. Review rendered text, links and counts. Update the changelog.
- By submitting, you agree to distribute your original contribution under the repository MIT license.
