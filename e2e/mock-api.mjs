// Local stand-in for the ZenDoc backend. The browser and the Next.js server
// (server actions) both call it, so the tests never reach a real API.
import { createServer } from "node:http";

const PORT = Number(process.env.MOCK_API_PORT ?? 4321);
const PREFIX = "/api/v1";
const PHOTO = "/apple-touch-icon.svg";

const base64Url = (value) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

const createToken = (email, role) =>
  [
    base64Url({ alg: "HS256", typ: "JWT" }),
    base64Url({ email, role, iat: 1767225600, exp: 4102444800 }),
    "mock-signature",
  ].join(".");

const specialties = ["Cardiology", "Neurology", "Orthopedics", "Dermatology"].map(
  (title, index) => ({ id: `specialty-${index + 1}`, title, icon: PHOTO }),
);

const doctors = [
  ["Dr. Amina Rahman", "Senior Cardiologist"],
  ["Dr. Karim Hossain", "Consultant Neurologist"],
  ["Dr. Nadia Islam", "Orthopedic Surgeon"],
].map(([name, designation], index) => ({
  id: `doctor-${index + 1}`,
  email: `doctor${index + 1}@example.test`,
  name,
  designation,
  profilePhoto: PHOTO,
  contactNumber: `0170000000${index + 1}`,
  address: "12 Lake Road, Dhaka",
  registrationNumber: `REG-${index + 1}`,
  experience: 8 + index,
  gender: index === 1 ? "MALE" : "FEMALE",
  apointmentFee: 500 + index * 100,
  qualification: "MBBS, FCPS",
  currentWorkingPlace: "City General Hospital",
  isDeleted: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  averageRating: 4.5,
  review: [],
  doctorSpecialties: [
    {
      doctorId: `doctor-${index + 1}`,
      specialtiesId: specialties[index].id,
      specialties: specialties[index],
    },
  ],
}));

const schedules = [
  ["2026-12-26T04:00:00.000Z", "2026-12-26T04:30:00.000Z"],
  ["2026-12-26T05:00:00.000Z", "2026-12-26T05:30:00.000Z"],
].map(([startDateTime, endDateTime], index) => ({
  id: `schedule-${index + 1}`,
  startDateTime,
  endDateTime,
}));

const doctorSchedules = schedules.map((schedule) => ({
  doctorId: doctors[0].id,
  scheduleId: schedule.id,
  isBooked: false,
  appointmentId: null,
  doctor: doctors[0],
  schedule,
}));

const appointments = schedules.map((schedule, index) => ({
  id: `appointment-${index + 1}`,
  status: "SCHEDULED",
  paymentStatus: index === 0 ? "PAID" : "UNPAID",
  videoCallingId: `call-${index + 1}`,
  doctor: doctors[index],
  patient: { id: "patient-1", name: "Rafi Ahmed", profilePhoto: PHOTO },
  schedule,
}));

const users = [
  ["admin@example.test", "ADMIN", "Admin User", "ACTIVE"],
  ["doctor@example.test", "DOCTOR", "Doctor User", "ACTIVE"],
  ["patient@example.test", "PATIENT", "Patient User", "BLOCKED"],
].map(([email, role, displayName, status], index) => ({
  id: `user-${index + 1}`,
  email,
  role: role.toLowerCase(),
  displayName,
  status,
  needPasswordChange: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  lastLoginAt: "2026-12-01T00:00:00.000Z",
  profileCompleteness: 80,
}));

const list = (data) => ({
  success: true,
  data,
  meta: { page: 1, limit: 10, total: data.length, totalPage: 1 },
});

const roles = {
  "superadmin@example.test": "SUPER_ADMIN",
  "admin@example.test": "ADMIN",
  "doctor@example.test": "DOCTOR",
  "patient@example.test": "PATIENT",
  "new.patient@example.test": "PATIENT",
};

const login = (body) => {
  const { email } = JSON.parse(body);
  const role = roles[email];
  if (!role) return { success: false, message: "Invalid email or password" };
  return {
    success: true,
    message: "Logged in successfully",
    data: { accessToken: createToken(email, role), needPasswordChange: false },
  };
};

const route = (method, path, params, body) => {
  if (method === "POST") {
    if (path === "/auth/login") return login(body);
    if (path === "/auth/refresh-token") return { success: false, data: null };
    if (path === "/user/create-patient")
      return { success: true, data: { id: "patient-new" } };
    if (path === "/schedule") return { success: true, data: [schedules[0]] };
    return undefined;
  }
  if (method !== "GET") return undefined;
  if (path === "/doctor") {
    const term = (params.get("searchTerm") ?? "").toLowerCase();
    return list(doctors.filter(({ name }) => name.toLowerCase().includes(term)));
  }
  if (path.startsWith("/doctor/")) {
    const doctor = doctors.find(({ id }) => path === `/doctor/${id}`);
    return doctor && { success: true, data: doctor };
  }
  switch (path) {
    case "/specialties":
      return list(specialties);
    case "/schedule":
      return list(schedules);
    case "/doctor-schedule":
      return list(doctorSchedules);
    case "/appointment/my-appointments":
      return list(appointments);
    case "/user/me":
      return { success: true, data: { ...doctors[0], role: "DOCTOR" } };
    case "/user/all":
      return list(users);
    case "/user/stats":
      return {
        totalUsers: 3,
        activeUsers: 2,
        newUsersThisMonth: 1,
        usersByRole: { super_admin: 0, admin: 1, doctor: 1, patient: 1 },
        growthRate: 12,
      };
    default:
      return undefined;
  }
};

createServer((request, response) => {
  const url = new URL(request.url, `http://127.0.0.1:${PORT}`);
  const headers = {
    "access-control-allow-origin": request.headers.origin ?? "*",
    "access-control-allow-credentials": "true",
    "access-control-allow-headers": "authorization, content-type",
    "access-control-allow-methods": "GET, POST, PATCH, DELETE",
    "content-type": "application/json",
  };
  if (request.method === "OPTIONS") {
    response.writeHead(204, headers).end();
    return;
  }
  if (url.pathname === "/health") {
    response.writeHead(200, headers).end("{}");
    return;
  }
  const chunks = [];
  request.on("data", (chunk) => chunks.push(chunk));
  request.on("end", () => {
    const result = route(
      request.method,
      url.pathname.replace(PREFIX, ""),
      url.searchParams,
      Buffer.concat(chunks).toString(),
    );
    response
      .writeHead(result ? 200 : 404, headers)
      .end(JSON.stringify(result ?? { message: "Not found" }));
  });
}).listen(PORT, "127.0.0.1");
