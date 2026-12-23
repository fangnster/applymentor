# Optional support channels

Only publish payment destinations the maintainer controls and has approved for public use. The published Alipay code accepts voluntary one-time support. ApplyMentor is free and open source. Sponsorship does not change software access or licensing. Describe any digital thank-you and the actual checkout terms separately. The project has no payment processor or donation tracking.

For a verified HTTPS destination, add an entry with name and url to src/funding.json. Supported hosts are listed in src/Funding.tsx. Rebuild, check the destination on a phone and desktop, and add the same verified route to both README files. GitHub's [funding configuration](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/displaying-a-sponsor-button-in-your-repository) supports eligible platforms and custom links. Never guess a handle. Confirm the recipient before enabling a public Sponsor button.

For Alipay, use only a long-lived receive-money code approved for publication. Never publish a payment authorization barcode, one-time code, account screenshot or private credential. Check the displayed recipient and remove unrelated image metadata. Review the asset and pin its digest in the source release checks before distribution. A payment provider can identify participants. Keep donations entirely separate from feedback, ranking and moderation.

## One-time support via Patreon

[The published post](https://www.patreon.com/applymentor/posts/support-once-yi-179156522) uses a one-time web price of US$4.99. Patreon unlocks the attached bilingual interview review card after checkout. The iOS app may show a higher price. Keep the PDF and signed download links off both sites and out of Git. The public pages show a preview and link to the [one-time checkout](https://www.patreon.com/checkout/applymentor?pvid=6272707). Confirm the product ID against the live Buy now link. Signed-out visitors sign in or register before checkout. If the post changes, update both support pages, both READMEs and the custom GitHub Sponsor link together. Verify the public price and attachment preview while signed out.

## International card tips

The default build has no Stripe link. Hong Kong Stripe accounts [cannot accept donations](https://support.stripe.com/questions/requirements-for-accepting-tips-or-donations). Check [account eligibility](https://support.stripe.com/questions/requirements-for-hong-kong-based-businesses) and confirm with Stripe that your actual use is eligible for tips on a service already provided. Never relabel a donation.

Only after approval, create a one-time [hosted Payment Link](https://docs.stripe.com/payment-links/create). Set the repository Actions variable `APPLYMENTOR_APPROVED_STRIPE_TIP_URL` to that verified public link under `https://buy.stripe.com/` without parameters. Rebuild the site and check both support pages. Remove the variable and rebuild to hide the option. Never configure a secret key, payment card data or receipt tracking here. A support link grants no access or benefits.
