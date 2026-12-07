# Optional support channels

Only publish payment destinations the maintainer controls and has approved for public use. Until then the app shows free GitHub support actions only. The project has no payment processor or donation tracking.

For a verified HTTPS destination, add an entry with name and url to src/funding.json. Supported hosts are listed in src/Funding.tsx. Rebuild, check the destination on a phone and desktop, and add the same verified route to both README files. GitHub's [funding configuration](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/displaying-a-sponsor-button-in-your-repository) supports eligible platforms and custom links. Never guess a handle. Confirm the recipient before enabling a public Sponsor button.

For Alipay, use only a long-lived receive-money code approved for publication. Never publish a payment authorization barcode, one-time code, account screenshot or private credential. Check the displayed recipient and remove unrelated image metadata. Review the asset and pin its digest in the source release checks before distribution. A payment provider can identify participants. Keep donations entirely separate from feedback, ranking and moderation.
