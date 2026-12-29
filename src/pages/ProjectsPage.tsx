import React from "react";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet";
import { projects } from "@/data/projects";

const ProjectsPage: React.FC = () => {
  return (
    <>
      <Helmet>
        <title>Projects - Mohanraj Parthasarathy</title>
        <meta
          name="description"
          content="Projects by Mohanraj Parthasarathy: Java and Spring Boot systems for factory floors, booking and queue platforms, and camera-based inspection."
        />
        <meta
          name="keywords"
          content="projects, portfolio, Java, Spring Boot, React, manufacturing software, computer vision"
        />
      </Helmet>

      <div className="min-h-screen bg-white dark:bg-gray-900">
        {/* Header with back button */}
        <div className="bg-gray-50 dark:bg-gray-800 py-8 header-offset">
          <div className="container mx-auto px-6">
            <Link
              to="/"
              className="inline-flex items-center text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 mb-6 transition-colors"
            >
              <ArrowLeft size={20} className="mr-2" />
              Back to Home
            </Link>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="text-center"
            >
              <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-gray-100 mb-6">
                All Projects
              </h1>
              <div className="w-24 h-1 bg-gradient-to-r from-blue-500 to-purple-600 mx-auto mb-6"></div>
              <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
                Backend, full-stack and camera inspection work since 2019
              </p>
            </motion.div>
          </div>
        </div>

        {/* Projects Grid */}
        <section className="section-padding">
          <div className="container mx-auto px-6">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {projects.map((project, index) => (
                <motion.div
                  key={project.title}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1, duration: 0.6 }}
                >
                  <Card className="h-full hover:shadow-xl transition-all duration-300 group">
                    <CardHeader>
                      <div className="flex justify-between items-start mb-2">
                        <CardTitle className="text-xl">
                          {project.title}
                        </CardTitle>
                        <Badge
                          variant="outline"
                          className="ml-3 shrink-0 text-xs cursor-default select-none"
                        >
                          {project.year}
                        </Badge>
                      </div>
                      <CardDescription className="text-gray-600 dark:text-gray-400">
                        {project.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {project.technologies.map((tech) => (
                          <Badge
                            key={tech}
                            variant="secondary"
                            className="text-xs cursor-default select-none"
                          >
                            {tech}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  );
};

export default ProjectsPage;
