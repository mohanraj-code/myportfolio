export interface Chapter {
  id: string;
  year: number;
  title: string;
  text: string[];
  /** What I worked with that year. */
  stack: string[];
  /** Page colour behind the 3D scene. */
  background: string;
  dark?: boolean;
}

// One chapter per year. The 3D scene for each one is in scenes.ts, in the same order.
export const chapters: Chapter[] = [
  {
    id: "y2018",
    year: 2018,
    title: "It’s amazing how a computer sees with some instructions",
    text: [
      "I’m Mohanraj Parthasarathy. I started my career with a lot of curiosity, amazed by the things I could do by programming.",
      "I understood how beautiful and useful mathematics is. I started to learn its concepts again, and this time I understood them practically, in my work.",
    ],
    stack: ["C#", "WinForms", "C++", "MFC", "OpenCV", "Basler Pylon"],
    background: "#000000",
    dark: true,
  },
  {
    id: "y2019",
    year: 2019,
    title: "Every step has to be reasonable",
    text: [
      "Image processing has a certain order. It starts with how the camera captures the detail. It ends with what the user wants to see: the colour, the position, the orientation or the decoded QR code.",
      "I learned, tested and updated the code again and again, mostly to see what information I could extract from an image.",
    ],
    stack: ["C#", "Emgu CV", "YOLO", "TensorFlow.NET", "CUDA", "ZXing"],
    background: "#f5f5f7",
  },
  {
    id: "y2020",
    year: 2020,
    title: "The challenge with QR codes is size and distance",
    text: [
      "When a QR code is small or far from the camera, blur and brightness can hide its information.",
      "I had to enhance the image first, so that nothing was lost.",
    ],
    stack: ["C#", "UWP", "WPF", "Emgu CV", "ZXing", "SQL Server"],
    background: "#ffffff",
  },
  {
    id: "y2021",
    year: 2021,
    title: "First find the box, then the relays",
    text: [
      "I wrote code to detect the relays in a circuit box. The boxes were not placed on a fixture, so they could be in any position.",
      "I had to find the position and orientation of the box first, and then map the relays on it.",
    ],
    stack: ["C#", "Emgu CV", "AKAZE", "Python", "YOLOv5", "Flask"],
    background: "#f5f5f7",
  },
  {
    id: "y2022",
    year: 2022,
    title: "The robot part was fun",
    text: [
      "I used my experience in image processing to develop a decision tree that lets a robot go to a specific point in 3D space.",
      "The challenge was the size and height of the boxes. Every time, it had to find the box from 3D points, and it had to be within 2 to 3 mm.",
    ],
    stack: ["C#", "Mech-Vision", "Mech-Eye SDK", "TCP/IP", "ASP.NET Core", "SQL Server"],
    background: "#0a0a0c",
    dark: true,
  },
  {
    id: "y2023",
    year: 2023,
    title: "Moving from C# to Java felt natural",
    text: [
      "When I moved into web apps, I used Spring Boot with React, so I had to learn Java. Its code structure looked similar to C#.",
      "I also learned how REST APIs and WebSocket work.",
    ],
    stack: ["Java", "Spring Boot", "WebSocket", "JWT", "MySQL", "Docker"],
    background: "#f5f5f7",
  },
  {
    id: "y2024",
    year: 2024,
    title: "The challenge is to choose the right tools",
    text: [
      "There are many ways to design and deploy a site. I want a tech stack that is stable and has a fast development cycle. I chose Spring Boot because I could learn only what my project needed.",
      "I still faced many configuration and syncing problems between the client, the server and the database.",
    ],
    stack: ["Java 17", "Spring Boot", "RabbitMQ", "Redis", "React", "TypeScript"],
    background: "#ffffff",
  },
  {
    id: "y2025",
    year: 2025,
    title: "I worked on everything, from the first commit to the server",
    text: [
      "Front end, back end and deployment. I read the documents and cleared my doubts on Stack Overflow.",
      "It was fun to find the solution to a problem, and to learn how the server works.",
    ],
    stack: ["Java 17", "Spring WebFlux", "SQL Server", "React", "TypeScript", "Docker"],
    background: "#0a0a0c",
    dark: true,
  },
  {
    id: "y2026",
    year: 2026,
    title: "Less is more",
    text: [
      "Web development has many concepts and decisions, and they make more sense as you get more experience.",
      "I also learned not to over-engineer when there is no need.",
    ],
    stack: ["Java 21", "Spring Boot", "PostgreSQL", "React", "Playwright", "GitLab CI/CD"],
    background: "#f5f5f7",
  },
];

export const links = [
  { label: "hello@itsmohanraj.com", href: "mailto:hello@itsmohanraj.com" },
  { label: "LinkedIn", href: "https://linkedin.com/in/mohanraj-parthasarathy" },
  { label: "GitHub", href: "https://github.com/mohanraj-code" },
];
