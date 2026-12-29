export interface Project {
  title: string;
  description: string;
  technologies: string[];
  year: string;
}

// The home page shows the first three.
// Keep client and product names out of this file.
export const projects: Project[] = [
  {
    title: "Line Management System",
    description:
      "A live screen for the factory floor. Supervisors see who is working at each process, who is on leave and who is replacing them. I started the Spring Boot backend and built the system with my team, including the React screens and the Excel import. In use at the client's site since June 2026.",
    technologies: [
      "Java 21",
      "Spring Boot",
      "WebSocket",
      "PostgreSQL",
      "Quartz",
      "React",
      "TypeScript",
    ],
    year: "2025 - 2026",
  },
  {
    title: "Factory Operations Dashboard",
    description:
      "Shows planned and actual work for each operator and marks late tasks. I built most of the backend and the web app, including JWT login with Spring Security, Excel import and export, and scheduled imports.",
    technologies: [
      "Java 17",
      "Spring WebFlux",
      "R2DBC",
      "Spring Security",
      "SQL Server",
      "Quartz",
      "React",
    ],
    year: "2025 - 2026",
  },
  {
    title: "Queue and Check-in Platform",
    description:
      "Customers find a business, join its queue and check in. I worked mainly on the backend services with a team. We used RabbitMQ as a shared message broker, so live updates reach every user even when several servers are running.",
    technologies: [
      "Java 17",
      "Spring Boot",
      "RabbitMQ",
      "WebSocket",
      "MySQL",
      "Redis",
      "Docker",
    ],
    year: "2023 - 2024",
  },
  {
    title: "Fabric Measuring Station",
    description:
      "A desktop station that measures the length and width of cloth with two overhead cameras. AI segmentation finds the cloth, then edge fitting measures it. I built most of the station, including camera calibration and the operator screens.",
    technologies: ["Python", "OpenCV", "PyTorch", "PySide6", "SQL Server"],
    year: "2025 - 2026",
  },
  {
    title: "Appointment Booking Platform",
    description:
      "Customers book, reschedule and cancel appointments from the web or a phone. I worked mainly on the backend services with a team: bookings, reminders, notifications and server set-up.",
    technologies: ["Java 17", "Spring Boot", "MySQL", "RabbitMQ", "Firebase"],
    year: "2024",
  },
  {
    title: "Question Answering Chatbots",
    description:
      "Chatbots that answer questions from an organisation's own documents, using retrieval-augmented generation (RAG). I built the server, the text search and the answers that appear as they are generated.",
    technologies: ["Python", "Flask", "RAG", "Azure AI", "PostgreSQL", "React"],
    year: "2023 - 2024",
  },
  {
    title: "Robotic Palletizing",
    description:
      "A robot that picks and stacks boxes, guided by a 3D camera. I wrote the TCP link between the robot and the vision software, and worked on detecting tilted boxes.",
    technologies: ["C#", ".NET Framework", "TCP/IP", "Mech-Vision"],
    year: "2022 - 2023",
  },
  {
    title: "Relay Box Inspection",
    description:
      "Checks relay boxes with a camera: it finds the relays, compares them with the plan and shows OK or NG. I wrote the relay detection part and later connected AI detection services to it.",
    technologies: ["C#", ".NET Framework", "Emgu CV", "YOLOv5"],
    year: "2020 - 2026",
  },
  {
    title: "Shelf QR Reader",
    description:
      "Takes one photo of a shelf, reads all the QR codes in it and saves where each item is. I started the project and wrote the desktop app, the tablet app and the decoding logic.",
    technologies: ["C#", "UWP", "Emgu CV", "ZXing", "YOLO"],
    year: "2019 - 2020",
  },
];
