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
    title: "It’s amazing how a computer sees with just a few instructions",
    text: [
      "I’m Mohanraj Parthasarathy. I started my career full of curiosity, amazed by what I could do with programming.",
      "That was when I saw how beautiful and useful mathematics is. I went back to its concepts, and this time I understood them in practice, through my work.",
    ],
    stack: ["C#", "WinForms", "C++", "MFC", "OpenCV", "Basler Pylon"],
    background: "#000000",
    dark: true,
  },
  {
    id: "y2019",
    year: 2019,
    title: "Every step needs a reason",
    text: [
      "Image processing follows a certain order. It starts with how the camera captures the details and ends with what the user wants to see: the colour, the position, the orientation or the decoded QR code.",
      "To get each step right, I tested and updated my code again and again, and learned how much information I could extract from an image.",
    ],
    stack: ["C#", "Emgu CV", "YOLO", "TensorFlow.NET", "CUDA", "ZXing"],
    background: "#f5f5f7",
  },
  {
    id: "y2020",
    year: 2020,
    title: "The challenge with QR codes is size and distance",
    text: [
      "When a QR code is small or far from the camera, blur and poor brightness can hide its information.",
      "So I had to enhance the image first, to make sure that nothing was lost.",
    ],
    stack: ["C#", "UWP", "WPF", "Emgu CV", "ZXing", "SQL Server"],
    background: "#ffffff",
  },
  {
    id: "y2021",
    year: 2021,
    title: "Find the box first, then the relays",
    text: [
      "I wrote code to detect the relays in a circuit box. The boxes were not held in a fixture, so they could be in any position.",
      "That is why I had to find the position and orientation of the box first, and only then map the relays onto it.",
    ],
    stack: ["C#", "Emgu CV", "AKAZE", "Python", "YOLOv5", "Flask"],
    background: "#f5f5f7",
  },
  {
    id: "y2022",
    year: 2022,
    title: "The robot part was fun",
    text: [
      "I used my image processing experience to build a decision tree that guides a robot to a specific point in 3D space.",
      "The challenge was that the boxes had different sizes and heights. Each time, the robot had to find the box from 3D points, with an accuracy of 2 to 3 mm.",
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
      "When I moved to web apps, I used Spring Boot with React, so I had to learn Java. It felt familiar because its code structure is similar to C#.",
      "Along the way, I also learned how REST APIs and WebSockets work.",
    ],
    stack: ["Java", "Spring Boot", "WebSocket", "JWT", "MySQL", "Docker"],
    background: "#f5f5f7",
  },
  {
    id: "y2024",
    year: 2024,
    title: "The challenge is choosing the right tools",
    text: [
      "There are many ways to design and deploy a web app, so I choose the tech stack with one clear objective: what the project needs.",
      "Some tools had a steep learning curve, so I chose Spring Boot, where I could learn just what the project needed. I also solved the setup, configuration and syncing problems between the front end, the back end and the database.",
    ],
    stack: ["Java 17", "Spring Boot", "RabbitMQ", "Redis", "React", "TypeScript"],
    background: "#ffffff",
  },
  {
    id: "y2025",
    year: 2025,
    title: "I worked on everything, from the first commit to the server",
    text: [
      "That meant the front end, the back end and the deployment. When I had doubts, I read the documentation and searched Stack Overflow.",
      "Finding the solution to a problem was fun, and so was learning how the server works.",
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
      "Web development has many concepts and decisions, and they make more sense with experience.",
      "That experience also taught me not to over-engineer when there is no need.",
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
