// Text copied from https://aceeducations.com/ (programme, terms and privacy pages).

export interface Program {
  id: string;
  title: string;
  text: string;
  outcome: string;
  points: string[];
  image: string;
}

export interface PolicySection {
  heading: string;
  paragraphs: string[];
  items: string[];
}

export const PROGRAMS: Program[] = [
  {
    "id": "a1",
    "title": "Junior Readers",
    "text": "This program introduces young learners to the basics of reading through engaging and interactive methods. Children develop letter recognition, sound awareness, and early word formation skills. It builds confidence while making learning fun and stress-free.",
    "outcome": "Outcome: Build Strong Reading Foundations Early",
    "points": [
      "Early reading skills",
      "Strong phonics base",
      "Improved word recognition",
      "Confidence in reading"
    ],
    "image": "/landing/program-1.webp"
  },
  {
    "id": "a2",
    "title": "Phonics Readers",
    "text": "Designed to strengthen phonics understanding, this course helps children decode words and improve pronunciation. Through structured lessons, students gain fluency in reading and clarity in speech. It creates a solid foundation for independent reading.",
    "outcome": "Outcome: Master Sounds, Read with Ease",
    "points": [
      "Better pronunciation clarity",
      "Strong decoding ability",
      "Improved reading fluency",
      "Enhanced listening skills"
    ],
    "image": "/landing/program-2.webp"
  },
  {
    "id": "a3",
    "title": "Pro Level Phonics Readers",
    "text": "This advanced phonics program focuses on complex sounds, blends, and reading accuracy. Students learn to read longer words and sentences with confidence. It prepares them for higher-level comprehension and communication.",
    "outcome": "Outcome: Advance Your Reading Mastery",
    "points": [
      "Advanced phonics skills",
      "Complex word reading",
      "Improved reading accuracy",
      "Strong language foundation"
    ],
    "image": "/landing/program-3.webp"
  },
  {
    "id": "a4",
    "title": "Advanced Level & Book Reading Course",
    "text": "This course enhances reading comprehension and encourages students to engage with books meaningfully. Learners develop the ability to understand, analyze, and express ideas clearly. It builds both knowledge and communication skills.",
    "outcome": "Outcome: Read, Understand, Express Confidently",
    "points": [
      "Strong comprehension skills",
      "Better vocabulary development",
      "Improved expression ability",
      "Habit of reading"
    ],
    "image": "/landing/program-4.webp"
  },
  {
    "id": "gr",
    "title": "Grammar Grade 1-2",
    "text": "This course is designed to introduce young learners to the basics of English grammar in a simple and engaging way. Students will learn sentence structure, parts of speech, and correct usage through fun activities and interactive lessons. It helps improve their reading, writing, and speaking confidence from an early stage.",
    "outcome": "Outcome: Build Strong Grammar Foundations Early",
    "points": [
      "Basic Sentence Formation",
      "Parts of Speech",
      "Vocabulary Building Skills",
      "Fun Learning Activities"
    ],
    "image": "/landing/program-5.webp"
  },
  {
    "id": "a6",
    "title": "Grammar Grade 3–4",
    "text": "Focused on school-level grammar, this course strengthens sentence structure and language rules. Students learn to write and speak correctly with clarity. It ensures academic improvement and better communication.",
    "outcome": "Outcome: Build Perfect Grammar Basics",
    "points": [
      "Correct sentence formation",
      "Strong grammar basics",
      "Improved writing skills",
      "Better language accuracy"
    ],
    "image": "/landing/program-6.webp"
  },
  {
    "id": "a7",
    "title": "Public Speaking",
    "text": "This course helps students overcome stage fear and build strong communication skills. Through activities and practice sessions, learners gain confidence in expressing their thoughts. It prepares them for real-world communication.",
    "outcome": "Outcome: Speak Confidently, Express Freely",
    "points": [
      "Increased speaking confidence",
      "Better voice clarity",
      "Improved body language",
      "Strong presentation skills"
    ],
    "image": "/landing/program-7.webp"
  },
  {
    "id": "a8",
    "title": "Creative Writing",
    "text": "This course encourages creativity and imagination through structured writing exercises. Students learn storytelling, sentence building, and expression techniques. It helps them write clearly and creatively.",
    "outcome": "Outcome: Turn Ideas into Words",
    "points": [
      "Enhanced creative thinking",
      "Better writing structure",
      "Improved imagination skills",
      "Strong storytelling ability"
    ],
    "image": "/landing/program-8.webp"
  },
  {
    "id": "a9",
    "title": "Maths Program",
    "text": "This program builds strong mathematical concepts through easy and engaging methods. Students improve problem-solving skills and logical thinking. It helps them gain confidence in handling numbers.",
    "outcome": "Outcome: Make Maths Simple and Fun",
    "points": [
      "Strong concept clarity",
      "Improved problem solving",
      "Faster calculation skills",
      "Logical thinking development"
    ],
    "image": "/landing/program-9.webp"
  },
  {
    "id": "a10",
    "title": "Hindi Program",
    "text": "This course focuses on reading, writing, and speaking Hindi effectively. Students develop language fluency and proper understanding of grammar. It strengthens both academic and communication skills.",
    "outcome": "Outcome: Learn Hindi with Confidence",
    "points": [
      "Improved language fluency",
      "Better reading skills",
      "Strong writing ability",
      "Clear pronunciation skills"
    ],
    "image": "/landing/program-10.webp"
  },
  {
    "id": "a11",
    "title": "General Knowledge Program",
    "text": "This program enhances awareness of the world through engaging topics and discussions. Students develop curiosity and critical thinking skills. It prepares them for academics and real-life understanding.",
    "outcome": "Outcome: Expand Knowledge Beyond Books",
    "points": [
      "Increased general awareness",
      "Better critical thinking",
      "Improved knowledge retention",
      "Stronger academic support"
    ],
    "image": "/landing/program-11.webp"
  },
  {
    "id": "workshop",
    "title": "Certified Phonics Workshop",
    "text": "A professional training program designed for educators and parents to master phonics teaching techniques. Covers 42 letter sounds, blending, segmenting, spelling rules, and tricky words with hands-on practice.",
    "outcome": "Outcome: Get certified and confidently teach phonics to children.",
    "points": [
      "Learn effective phonics methods.",
      "Practice teaching techniques.",
      "Join live interactive sessions.",
      "Earn professional certification."
    ],
    "image": "/landing/program-12.webp"
  }
];

export const TERMS: PolicySection[] = [
  {
    "heading": "1. Acceptance of Terms",
    "paragraphs": [
      "By enrolling in any course, program, or service offered by Ace Education, you agree to comply with and be bound by these Terms and Conditions."
    ],
    "items": []
  },
  {
    "heading": "2. Courses & Services",
    "paragraphs": [
      "Ace Education provides educational programs including phonics, grammar, public speaking, creative writing, and other skill-based courses.We reserve the right to modify course content, structure, or schedules without prior notice."
    ],
    "items": []
  },
  {
    "heading": "3. Enrollment & Fees",
    "paragraphs": [],
    "items": [
      "All fees must be paid in advance unless otherwise agreed.",
      "Fees are non-transferable between students.",
      "Enrollment is confirmed only after successful payment."
    ]
  },
  {
    "heading": "4. Refund Policy",
    "paragraphs": [],
    "items": [
      "Fees once paid are non-refundable except in exceptional cases approved by management.",
      "No refunds will be issued for missed classes or partial attendance."
    ]
  },
  {
    "heading": "5. Attendance & Conduct",
    "paragraphs": [],
    "items": [
      "Students must attend classes regularly and be punctual.",
      "Misbehavior, disruption, or disrespect may lead to termination without refund."
    ]
  },
  {
    "heading": "6. Online Classes (if applicable)",
    "paragraphs": [],
    "items": [
      "Students must ensure stable internet and proper devices.",
      "Ace Education is not responsible for technical issues on the student’s side."
    ]
  },
  {
    "heading": "7. Intellectual Property",
    "paragraphs": [],
    "items": [
      "All study materials, content, and resources are owned by Ace Education.",
      "Copying, sharing, or redistributing materials without permission is strictly prohibited."
    ]
  },
  {
    "heading": "8. Performance Disclaimer",
    "paragraphs": [],
    "items": [
      "We aim to improve student skills, but results may vary based on individual effort and consistency.",
      "No guarantee of specific outcomes is provided."
    ]
  },
  {
    "heading": "9. Privacy Policy",
    "paragraphs": [],
    "items": [
      "Student data will be used only for educational and administrative purposes.",
      "We do not sell or share personal information with third parties."
    ]
  },
  {
    "heading": "10. Limitation of Liability",
    "paragraphs": [
      "Ace Education will not be liable for any indirect, incidental, or consequential damages arising from the use of our services."
    ],
    "items": []
  },
  {
    "heading": "11. Termination",
    "paragraphs": [
      "We reserve the right to terminate enrollment if a student violates these terms or engages in inappropriate conduct."
    ],
    "items": []
  },
  {
    "heading": "12. Changes to Terms",
    "paragraphs": [
      "Ace Education may update these Terms and Conditions at any time. Continued use of services means acceptance of updated terms."
    ],
    "items": []
  },
  {
    "heading": "13. Governing Law",
    "paragraphs": [
      "These terms shall be governed by the laws of India."
    ],
    "items": []
  }
];

export const PRIVACY: PolicySection[] = [
  {
    "heading": "1. Introduction",
    "paragraphs": [
      "Ace Education is committed to protecting the privacy of students, parents, and users. This Privacy Policy explains how we collect, use, and safeguard your information when you use our services."
    ],
    "items": []
  },
  {
    "heading": "2. Information We Collect",
    "paragraphs": [
      "We may collect the following types of information:"
    ],
    "items": [
      "Personal Information: Student name, parent/guardian name, contact number, email address",
      "Academic Information: Course details, progress, performance data",
      "Technical Data: IP address, device information (for online classes)",
      "Payment Information: Transaction details (we do not store card/banking details directly)"
    ]
  },
  {
    "heading": "3. How We Use Your Information",
    "paragraphs": [
      "We use collected data to:"
    ],
    "items": [
      "Provide and manage courses",
      "Communicate with students and parents",
      "Track academic progress",
      "Improve our services and learning experience",
      "Send updates, announcements, or important notifications"
    ]
  },
  {
    "heading": "4. Sharing of Information",
    "paragraphs": [],
    "items": [
      "We do not sell or rent personal data to third parties",
      "Information may be shared with trusted service providers (e.g., payment gateways, communication tools) strictly for operational purposes",
      "Data may be disclosed if required by law"
    ]
  },
  {
    "heading": "5. Data Protection & Security",
    "paragraphs": [
      "We take reasonable measures to protect your information from unauthorized access, misuse, or disclosure. However, no digital system is completely secure, so we cannot guarantee absolute security."
    ],
    "items": []
  },
  {
    "heading": "6. Children’s Privacy",
    "paragraphs": [],
    "items": [
      "Since our services involve minors, parent/guardian consent is required for enrollment",
      "We collect only necessary information related to educational purposes",
      "Parents/guardians can request access, correction, or deletion of their child’s data"
    ]
  },
  {
    "heading": "7. Cookies & Tracking (for website)",
    "paragraphs": [
      "Our website may use cookies or similar technologies to enhance user experience and analyze traffic. You can disable cookies through your browser settings."
    ],
    "items": []
  },
  {
    "heading": "8. Data Retention",
    "paragraphs": [
      "We retain personal information only as long as necessary for educational and administrative purposes or as required by law."
    ],
    "items": []
  },
  {
    "heading": "9. Your Rights",
    "paragraphs": [
      "You have the right to:"
    ],
    "items": [
      "Access your data",
      "Request correction of incorrect information",
      "Request deletion of data (subject to legal/operational requirements)"
    ]
  },
  {
    "heading": "10. Third-Party Links",
    "paragraphs": [
      "Our website or communication may contain links to third-party platforms. We are not responsible for their privacy practices."
    ],
    "items": []
  },
  {
    "heading": "11. Changes to This Policy",
    "paragraphs": [
      "Ace Education may update this Privacy Policy from time to time. Continued use of our services implies acceptance of the updated policy."
    ],
    "items": []
  }
];
