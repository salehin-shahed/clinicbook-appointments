// ClinicBook demo data — every person, price and appointment is fictional.
const PRACTITIONERS = [
  { id: "sarah-khan", name: "Dr Sarah Khan", specialty: "Dentistry", role: "Principal Dentist", rating: 4.9, reviews: 412, experience: 14, languages: "English · Bengali · Urdu", room: "Surgery 1", initials: "SK", colour: "#0e7490" },
  { id: "james-lee", name: "James Lee", specialty: "Physiotherapy", role: "Senior Physiotherapist", rating: 4.8, reviews: 286, experience: 11, languages: "English · Mandarin", room: "Physio Studio", initials: "JL", colour: "#15803d" },
  { id: "amara-osei", name: "Dr Amara Osei", specialty: "General Practice", role: "GP", rating: 4.9, reviews: 538, experience: 16, languages: "English · French", room: "Consulting 2", initials: "AO", colour: "#7c3aed" },
  { id: "priya-nair", name: "Dr Priya Nair", specialty: "Dermatology", role: "Consultant Dermatologist", rating: 4.8, reviews: 197, experience: 12, languages: "English · Hindi · Malayalam", room: "Consulting 3", initials: "PN", colour: "#be185d" },
  { id: "tom-baker", name: "Tom Baker", specialty: "Chiropractic", role: "Chiropractor", rating: 4.7, reviews: 164, experience: 9, languages: "English", room: "Treatment 1", initials: "TB", colour: "#b45309" },
  { id: "lena-fischer", name: "Lena Fischer", specialty: "Optometry", role: "Optometrist", rating: 4.9, reviews: 231, experience: 10, languages: "English · German", room: "Eye Suite", initials: "LF", colour: "#1d4ed8" }
];

const TREATMENTS = [
  { id: "dental-check", specialty: "Dentistry", name: "Dental check-up", price: 45, duration: 30, desc: "Full examination, oral-cancer screening and a clear treatment plan." },
  { id: "hygiene", specialty: "Dentistry", name: "Hygiene clean & polish", price: 75, duration: 45, desc: "Scale, polish and personalised gum-care advice." },
  { id: "whitening", specialty: "Dentistry", name: "Teeth whitening consult", price: 60, duration: 30, desc: "Suitability check, shade guide and home-kit options explained." },
  { id: "tooth-pain", specialty: "Dentistry", name: "Tooth pain appointment", price: 85, duration: 60, desc: "Same-week urgent assessment with X-ray if needed." },
  { id: "physio-assess", specialty: "Physiotherapy", name: "Initial physio assessment", price: 70, duration: 60, desc: "Movement testing, diagnosis and a rehab plan you can follow at home." },
  { id: "physio-follow", specialty: "Physiotherapy", name: "Physio follow-up", price: 55, duration: 45, desc: "Progress review, hands-on treatment and exercise progression." },
  { id: "sports-injury", specialty: "Physiotherapy", name: "Sports injury clinic", price: 80, duration: 60, desc: "Return-to-sport testing for runners, lifters and team players." },
  { id: "gp-consult", specialty: "General Practice", name: "GP consultation", price: 65, duration: 30, desc: "One concern, properly listened to, with prescription if appropriate." },
  { id: "health-screen", specialty: "General Practice", name: "Annual health screen", price: 149, duration: 60, desc: "Blood pressure, BMI, bloods review and lifestyle plan." },
  { id: "gp-follow", specialty: "General Practice", name: "GP follow-up", price: 40, duration: 15, desc: "Results, medication review or a quick progress check." },
  { id: "skin-check", specialty: "Dermatology", name: "Full skin & mole check", price: 120, duration: 45, desc: "Dermatoscope examination with a written summary." },
  { id: "acne", specialty: "Dermatology", name: "Acne treatment plan", price: 95, duration: 30, desc: "Evidence-based routine and prescription options." },
  { id: "eczema", specialty: "Dermatology", name: "Eczema review", price: 85, duration: 30, desc: "Trigger review and a flare-up plan that fits daily life." },
  { id: "chiro-assess", specialty: "Chiropractic", name: "Back & neck assessment", price: 65, duration: 45, desc: "Posture, mobility and nerve screening with honest advice." },
  { id: "chiro-adjust", specialty: "Chiropractic", name: "Chiropractic adjustment", price: 50, duration: 30, desc: "Gentle adjustment plus mobility homework." },
  { id: "eye-test", specialty: "Optometry", name: "Comprehensive eye test", price: 40, duration: 45, desc: "Vision, eye health and retinal imaging included." },
  { id: "contact-lens", specialty: "Optometry", name: "Contact lens fitting", price: 55, duration: 45, desc: "Trial lenses, handling tuition and aftercare plan." },
  { id: "dry-eye", specialty: "Optometry", name: "Dry-eye assessment", price: 70, duration: 30, desc: "Tear-film testing and a treatment plan for screen-heavy days." }
];

const SEEDED_PATIENTS = [
  "Emma Wilson", "Oliver Brown", "Aisha Rahman", "George Taylor", "Mei Chen",
  "Lucas Murphy", "Fatima Ali", "Harry Davies", "Sofia Rossi", "Noah Evans",
  "Grace O'Brien", "Arjun Patel", "Ella Thompson", "Yusuf Ahmed", "Mia Clarke",
  "Ethan Wright", "Zara Hussain", "Leo Martin", "Ruby Hughes", "Adam Novak"
];

const CLINIC = {
  name: "Northgate Health Clinic",
  address: "42 Northgate, Leeds LS1 4AB",
  phone: "0113 496 0200",
  depositRate: 0.2
};
