# ADSIGN Skill Academy: console guide

For main admins, office staff and instructors. Sign in at `/login`; the console opens at
`/admin/dashboard` and shows only the sections your role can use.

## Who can do what

| Task | Main admin (max 3) | Office staff | Instructor |
|---|:-:|:-:|:-:|
| Create and edit courses, modules, lessons, materials | ✔ | ✔ | ✔ own courses |
| Change prices, delete courses/modules/lessons/live classes | ✔ PIN + OTP | ✖ | ✖ |
| Live classes and batches | ✔ | ✔ | ✔ own courses |
| Grade assignments and projects, reset quiz attempts | ✔ | ✖ | ✔ own students |
| Students, enrolments, reports | ✔ all | ✔ all | ✔ own courses |
| Enquiries, admissions, notifications | ✔ | ✔ | ✖ |
| Payments & invoices | ✔ (refunds: PIN + OTP) | ✔ view | ✖ |
| Approve mobile number changes and instructor links | ✔ | view | ✖ |
| Website pages (Terms, Privacy, Refund, Contact) | ✔ | view | ✖ |
| SEO & analytics | ✔ | ✔ | ✖ |
| Website contact details, WhatsApp alert number | ✔ | view | ✖ |
| Users & roles, settings, revoke certificates | ✔ PIN + OTP | ✖ | ✖ |
| Activity log and undo | ✔ | ✖ | ✖ |
| Events, landing pages | ✔ (delete) | ✔ | ✖ |
| Hand out assignments to batches | ✔ | ✔ | ✔ own courses |
| Reports and CSV exports | ✔ all | ✔ all | ✔ own courses (no revenue or leads) |
| Certificate template and signatures | ✔ | view | ✖ |

## Security PIN and OTP (main admins)

1. Open **My Security** and set a 4–6 digit PIN (you need your account password).
2. When you do a protected action (price, refund, deletion, role change), a box asks for the PIN,
   then a code sent to your phone or email. After that, protected actions work without asking
   again for 10 minutes.
3. Never share your PIN. Five wrong PINs lock it for 15 minutes.

## Daily work

- **Enquiries:** new leads from the website. Call or WhatsApp from the card, change the status
  (New → Contacted → Enrolled/Closed) and add follow-up notes. New enquiries are also emailed to the team.
- **Approvals:** students who changed their mobile number (already confirmed with an OTP) wait
  here. Check it is really them, then **Approve** or **Decline** with a reason; they get an email.
  New or changed instructor social links also wait here: tick the links to publish and press
  **Approve selected**, or **Decline**. Under **Live instructor links** a main admin can **Hide** any
  link that is already on the website.
- **Payments & invoices:** every payment with its GST invoice (download the PDF from the invoice
  number). Main admins can refund; course access is then suspended automatically.
- **Video activity:** who watched which lesson, on which device and network. Accounts seen on 3 or more
  networks in a day are highlighted as possible account sharing.
- **Review queue (instructors):** grade submitted assignments and projects with feedback. The pass mark
  is shown next to the grade box (80% of the marks unless the course says otherwise). A grade below the
  pass mark is sent back to the student as **Changes requested**, so they improve and resubmit.

## Courses, materials and live classes

Open **Courses** and press **Manage** on a course. The course editor has four tabs:

- **Curriculum & materials:** add modules and lessons, edit a lesson's title and summary, and press
  **Upload material** on a lesson to attach a PDF, slides, document, spreadsheet, image or ZIP. Students
  download materials through a private link that works only for them and expires after 15 minutes.
- **Pass marks & rules:** module test, mock test, assignment and final exam pass marks (80% by
  default), quiz attempts, video completion %, lesson order lock and watermark. Saving updates every
  test in the course.
- **Course details:** title, description, category, level, publish status, image and price (a price
  change needs a main admin's PIN + OTP). Under **Course page content** you set the teaching
  language and the lists shown on the public course page: **What you'll learn**, **Requirements** and
  **Who this course is for** (one point per line). If "What you'll learn" is empty, the page lists
  the lesson titles instead.
- **Live classes:** schedule a class for a batch (topic, start time, length, Zoom/Meet/other link) and
  add the recording link afterwards. Students can join from 15 minutes before the start.

## Home page

**Console → Home page** (main admins and office staff) changes the home page without a developer.
Press **Save home page** at the bottom when you are done; the website shows the changes within about
30 seconds. Unsaved changes are marked, and leaving the page asks you to confirm.

- **Photos & video:** the hero photo, the video behind the round play button (YouTube, Vimeo or a
  direct .mp4 link; it opens in a pop-up), the "WOW" categories background and the phone cut-out, the
  "Everything you need" photo (a wide crop for computers and a taller one for phones) and the red
  instructors panel (background, instructor photo, optional video). Each image shows its recommended
  size; JPG, PNG or WebP up to 3 MB.
- **Offer of the month:** upload the month's artwork for computers (1240 × 332) and, if you have it,
  a phone version (720 × 650). Set the link it opens and switch the banner on or off. It also shows
  on the courses page.
- **Associate institutes:** the "Trusted by more than … institutes" strip. Add each institute's logo
  and name, set the number in the heading (e.g. "14+"), and tick **Show on the website** when ready.
- **Testimonials:** learner photo, name, course or degree, year, quote and an optional video story.
  Ticked stories show on the home page (the first five); all of them appear on the **Learner
  stories** page (`/testimonials`). The three supplied stories are samples: replace them with real
  learners.
- **Student creatives:** image, title, student name and how it opens (enlarged picture, video in a
  pop-up, or a link). The first five ticked ones fill "Student Project Showcase"; all of them appear
  on **All creatives** (`/creatives`).
- **Headline numbers:** the red band under the hero counts categories, courses, video lessons and
  assignments automatically. Choose **Set the numbers myself** to show your own figures instead.
- **Restore original artwork** (main admins) removes the saved changes and brings back the client's
  original images.

Courses are added in **Courses → New course**: give the price in rupees (including GST) and pick a
category from the list or type a new one. New courses start as drafts; add modules and lessons in the
editor, then publish.

## Website pages, SEO and contact details

- **Website pages:** a main admin edits the wording of Terms & Conditions, Privacy Policy, Refund &
  Cancellation and the Contact page intro. Write in plain text: start a line with `## ` for a heading
  and `- ` for a bullet, wrap words in `**double stars**` for bold, and write links as
  `[text](/contact)`. Use **Preview** before saving. Every save is kept under **Versions**, and any
  earlier version can be restored.
- **SEO & analytics** (main admins and staff): set the title, description and share image for the
  home page, each main page, each course and each instructor, or tick **Hide from Google**. Paste the
  Google Search Console verification code and the Google Analytics 4, Google Ads and Meta Pixel IDs
  here; they take effect on the website within about a minute.
- **Website settings** (main admins): the email, phone, WhatsApp number, address and office hours shown
  on the website, and the **WhatsApp number that receives new-enquiry alerts** (+91 96813 86103 by
  default). Real WhatsApp messages start once a WhatsApp Business provider is connected (see the
  deployment guide); until then the alerts are recorded in **Notifications** and sent by email.

## Events and programmes

**Events** lists workshops, seminars, webinars, bootcamps and programmes. Press **New event**, fill in
the title, summary, date and time, where it happens (online, in person or both) and the number of
seats, and set the status to **Published** to show it on the website's Events page.

- People register on the event page. When the seats are full they join a **waiting list**; when a
  seat is cancelled, the next person gets it automatically and is emailed.
- The online join link is emailed only to registered people and never shown on the website.
- Open **Registrations** to mark people as attended, give a seat to someone waiting, cancel, or
  download the list (CSV). Cancelling an event emails everyone registered.
- Paid events show the fee; your team collects it (online payment for events is not built yet).

## Landing pages

**Landing Pages** builds campaign pages for ads and social media at `/lp/your-link`. A new page starts
with a ready-made layout. Open a block to edit it, use the arrows to reorder, and **Add block** for
more (headline, benefits, numbers, courses, reviews, questions, enquiry form, call to action, image,
YouTube video, event). The preview on the right shows what visitors see.

- **Publish** makes the page live; **Unpublish** hides it again.
- Every enquiry from the page is tagged with it, so the list shows visits, leads and conversion.
- Add `?utm_source=facebook&utm_campaign=dec-admissions` to the link in your ads; each lead then shows
  which ad it came from (also in **Enquiries** and the **Enquiries** report).

## Assignments for batches

In **Courses → Manage → Assignments & batches**, give each module assignment to a batch with a due
date and an optional note. Students in that batch get an email and an in-app notice, see the due
date on the assignment, and see it marked **Overdue** if they miss it. Work that arrives after the
due date is marked **Late** in the Review queue. Students without a batch can still submit at any time.

## Reports

**Reports** has an Overview (8-week trends and best-selling courses) and detailed reports: Enrolments,
Student progress (with **At risk** learners who have been inactive for 14 days), Assessments (best
quiz, mock and final results), Hardest questions, Live attendance, Revenue, Enquiries and Events.
Filter by dates, course, batch and status, sort any column, and press **CSV** to open the report in
Excel. Instructors see only their own courses; revenue, enquiries and events are for admins and staff.

## Certificates

**Certificates** sets the ADSIGN certificate: heading, completion statement and the two signatures
(name, title and an optional signature image; signature 2 can print each course's own instructor).
Press **Preview PDF** to check it. New certificates use the saved template; certificates already
issued keep the signatures they were issued with. The list below shows every certificate with its
PDF, and a main admin can **Revoke** one (PIN + OTP); the verify page then shows it as revoked.

## Undoing mistakes (Activity log)

Every change in the console is recorded with the old and new values. A main admin can press **Undo** to:

- restore old field values (for example a lesson title a staff member changed by mistake);
- restore a deleted course, module or lesson (deleted items go to a trash, not away for ever);
- remove something created by mistake.

If the item was changed again later, the system warns you before overwriting the newer change.

## Students' devices

Students (including the demo students) can stay signed in on **one phone and one computer**. A new
browser asks for a one-time code first. Signing in on another device signs
out the older one, and only one video can play at a time, even across tabs of the same browser. Students see and sign out their devices on
their profile page. If a student loses a phone, staff can sign that device out from support.

## Instructor public profile

Instructors fill in **Public Profile** (headline, bio, skills, links) and tick "Show my profile
on the website". The profile appears on the Instructors page and on their course pages.

- **Photo:** press **Upload photo** (or **Replace photo**), choose a JPG, PNG or WebP image, drag and zoom
  to pick the square, then **Save photo**. It is saved at 512 × 512.
- **Links:** new or changed links show **Waiting for approval** until a main admin approves them in
  **Approvals**; removing a link takes effect at once. A main admin's own links go live straight away.
- **Experience and achievements:** press **Add role** for each job (role, company, period, one line
  about the work; up to 8), and list awards in **Achievements**, separated by commas (for example
  "Best Teacher 2025"). They show on the profile under **Professional Experience** and **Achievements**.
- The profile page also shows figures worked out automatically: rating, learners, lessons, quiz sets,
  assignments and live-class hours from the instructor's published courses. The **View Courses** tab
  lists those courses, and **Personal Mentorship Request** opens the contact form with the
  instructor's name filled in.

## Student IDs

Every student gets an ID such as **ADS-2026-000123** when they register (website sign-up, admission
form or payment). Students can sign in with the ID, their email or their mobile number.

## Help

The **Help** item in the console menu opens this guide.
