 # MetaLearn Admin Manual

This manual explains how to log in as an administrator, create courses, add lessons, set up exams, and monitor students on the MetaLearn platform.

## 1. Admin Login

1. Navigate to `http://localhost:3000/login` in your web browser.
2. Enter the admin credentials:
   - **Email:** `admin@metalearn.io`
   - **Password:** `Admin@123`
3. Click "Sign In". You will be redirected to the Admin Dashboard.

## 2. Navigating the Admin Dashboard

The dashboard provides a quick overview of platform metrics:

- **Total Students:** Number of registered learners.
- **Active Courses:** Courses currently published and available.
- **Certificates Issued:** Total number of blockchain-verified certificates generated.

Use the left sidebar navigation to switch between Dashboard, Courses, and Students.

## 3. Creating a New Course

1. Click on **Courses** in the sidebar.
2. Click the **"Create Course"** button.
3. Fill in the required details:
   - **Title:** e.g., "Introduction to Smart Contracts"
   - **Category:** e.g., "Blockchain"
   - **Difficulty:** Select from Beginner, Intermediate, or Advanced.
   - **Description:** Provide a detailed overview of the course.
   - **Slug:** A URL-friendly version of the title (e.g., `intro-to-smart-contracts`).
   - **Duration:** Estimated hours to complete.
4. **Important:** Check the **"Publish Course"** toggle if you want students to see it immediately.
5. Click **"Save Course"**. Once saved, you'll be able to manage its lessons and exam.

## 4. Adding Lessons to a Course

After a course is created:

1. Find your course in the **Courses** list and click **"Manage"** or **"Edit"**.
2. Scroll to the **Lessons** section and click **"Add Lesson"**.
3. Fill in the lesson details:
   - **Title:** e.g., "What is Gas?"
   - **Content Type:** Video or Article.
   - **Content URL:** Link to the video or article content.
   - **Duration:** Estimated minutes.
4. Click **"Save Lesson"**. You can add as many lessons as needed.

## 5. Setting Up the Final Exam

An exam is required for students to earn their blockchain certificate.

1. In the course management page, scroll to the **Exam Setup** section.
2. Click **"Create Exam"**.
3. Define the exam rules:
   - **Passing Score:** Minimum percentage required to pass (e.g., 70%).
   - **Time Limit:** Maximum time allowed in minutes.
4. Add questions to the exam:
   - Type the **Question Text**.
   - Provide up to 4 possible **Options**.
   - Select the **Correct Answer**.
5. Save the exam. The course is now completely ready for students!

## 6. Verifying Certificates

When a student completes all lessons and passes the final exam, the system automatically mints a certificate onto the Hyperledger Besu blockchain.

- You can view total issued certificates on your **Dashboard**.
- The certificates are stored permanently on IPFS, and the transactional proof is locked into the smart contract.
