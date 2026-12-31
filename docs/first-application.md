# Your first application

[Local setup](local.md) · [Search guide](seeker.md) · [简体中文](first-application.zh-CN.md)

Open `http://127.0.0.1:8765/?lang=en#/web-seeker` after starting the local service. Follow the screenshots using fictional details.

## 1. Save a posting

Choose **Hong Kong · Credit analyst** and **Search jobs**. Check **View posting**, then **Save job**. If you already have a link or screenshot, use **Add a posting** and **Save & prepare**. No résumé is needed to save a job.

![Two fictional credit analyst openings in Hong Kong](discovery-en.png)

## 2. Check the evidence

In **Résumé & data**, import or paste your résumé. Review the text and choose **Save master**. In **My jobs**, open the saved role and choose **Application**. If you only saved a link, use **Edit job** to add the job description first.

For a credit analyst role, explain how you assessed an issuer's cash flow. If the role requires offshore bond research, check that separately. Expand the duty and use **Add experience** only for work you actually did.

![Comparing a fictional résumé with job requirements](preview.png)

## 3. Apply and practise

Open the role in **My jobs** and use **Tailor résumé** to edit a copy. Apply on the original site, then set the stage and follow-up date under **Application**. Choose **Interview practice**. Practise explaining your decision, the evidence and what would change your mind.

![Credit interview practice with a fictional answer](practice-en.png)

Before changing devices or clearing browser data, export a backup under **Résumé & data** and keep it private.

<a name="retry"></a>

## Practice question · A timed-out request

> The service has written an order to the database, but the caller timed out. When the caller retries the same request, what should the API return?

Explain how you recognise the original request and prevent duplicate writes. Now suppose two retries arrive together. Which test would show that the system creates only one order?

Share this fictional question with a colleague and compare answers. To practise in the app, [start the local service](local.md) and open `http://127.0.0.1:8765/?lang=en&case=tech&exercise=retry#/demo/job/demo0`. The public link contains no answers.
