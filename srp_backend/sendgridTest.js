require('dotenv').config();
const sgMail = require('@sendgrid/mail');

sgMail.setApiKey(process.env.SENDGRID_API_KEY);

const msg = {
  to: 'preethipandian06@gmail.com',
  from: process.env.EMAIL_FROM,
  subject: 'SendGrid API Test',
  text: 'Hello! This is a test message from SendGrid.',
};

sgMail
  .send(msg)
  .then(() => console.log('✅ Email sent successfully!'))
  .catch((error) => {
    console.error('❌ Error sending email:');
    console.error(error.response.body.errors);
  });
