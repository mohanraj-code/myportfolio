import React from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface Experience {
  title: string;
  company: string;
  period: string;
  description: string;
}

const Experience: React.FC = () => {
  const company = "Ziliconcloud (formerly Mothercode Software Systems), Chennai";

  const experience: Experience[] = [
    {
      title: "Lead Engineer",
      company,
      period: "2024 - Present",
      description:
        "Lead two people and take systems from the first commit to the client's site. Started the backends of a line management system and an operations dashboard in Java and Spring Boot, and work on their React screens.",
    },
    {
      title: "Senior System Analyst",
      company,
      period: "2023 - 2024",
      description:
        "Moved to backend work in Java and Spring Boot. Built services for queue, check-in and appointment platforms with a team, and question answering chatbots in Python.",
    },
    {
      title: "System Analyst",
      company,
      period: "2018 - 2023",
      description:
        "Built C# and .NET Framework desktop apps for camera-based inspection, QR code reading and robot integration.",
    },
  ];

  return (
    <section
      id="experience"
      className="section-padding bg-slate-50 dark:bg-gray-800 section-transition relative"
    >
      {/* Gradient overlay for smooth transition */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-slate-50 dark:from-gray-900 to-transparent opacity-60 z-5"></div>

      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: [0.4, 0, 0.2, 1] }}
          viewport={{ once: true, margin: "-100px" }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900  dark:text-gray-100 mb-6">
            Experience
          </h2>
          <div className="w-24 h-1 bg-gradient-to-r from-blue-500 to-purple-600 mx-auto mb-6"></div>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            At one company since 2018, from C# to Java
          </p>
        </motion.div>

        <div className="max-w-4xl mx-auto ">
          {/* Experience */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: [0.4, 0, 0.2, 1] }}
            viewport={{ once: true, margin: "-50px" }}
          >
            <div className="space-y-6">
              {experience.map((job, index) => (
                <motion.div
                  key={job.title}
                  initial={{ opacity: 0, y: 30, scale: 0.95 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    delay: index * 0.2,
                    duration: 0.8,
                    ease: [0.4, 0, 0.2, 1],
                  }}
                  viewport={{ once: true, margin: "-30px" }}
                  whileHover={{ y: -4, transition: { duration: 0.3 } }}
                >
                  <Card className="hover:shadow-xl hover:shadow-blue-500/10 transition-all duration-500 backdrop-blur-sm border-gray-200/50 dark:border-gray-700/50">
                    <CardHeader>
                      <CardTitle className="text-xl">{job.title}</CardTitle>
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                        <span className="text-blue-600 dark:text-blue-400 font-semibold">
                          {job.company}
                        </span>
                        <span className="text-gray-500 dark:text-gray-400 text-sm">
                          {job.period}
                        </span>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-gray-600 dark:text-gray-400">{job.description}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default Experience;
