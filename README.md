# Softbeat theme

Shopify theme (Online Store 2.0). Black, pink and burgundy. Homepage, product page and reviews page, with every call-to-action sent to the product page.

- Brand name, colors and the main product are in **Theme settings**.
- Reviews page: create a page named "Reviews" and give it the **page.reviews** template, then add Review blocks.
- FAQs page: create a page named "FAQs" with the **page.faqs** template.
- Contact page: create a page with the handle `contact` (the default page template shows a contact form).
- `holder-product.csv`: import in Products > Import to create a draft placeholder product.

## Holder product (mock)

Theme settings > Holder product (mock) is ON by default. While on, the site shows a built-in placeholder product that does
not exist in Shopify, and every button goes to the holder page (`page.holder` template, reached through
`/pages/contact?view=holder` in the preview). When the real product is in Shopify, turn that setting OFF and set the main product.
Reference product details came from an AliExpress listing; fulfillment is through TeamDrop.
