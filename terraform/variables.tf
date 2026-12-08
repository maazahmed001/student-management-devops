variable "network_name" {
  description = "Name of the Docker network for Student Management services"
  type        = string
  default     = "student-mgmt-tf-network"
}

variable "volume_name" {
  description = "Name of the persistent Docker volume for PostgreSQL"
  type        = string
  default     = "student-mgmt-tf-pgdata"
}

variable "db_image" {
  description = "Docker image for PostgreSQL database"
  type        = string
  default     = "postgres:16-alpine"
}

variable "db_container_name" {
  description = "Container name for PostgreSQL database"
  type        = string
  default     = "student-mgmt-tf-db"
}

variable "db_user" {
  description = "PostgreSQL username"
  type        = string
  default     = "student_user"
}

variable "db_password" {
  description = "PostgreSQL password"
  type        = string
  default     = "student_pass"
  sensitive   = true
}

variable "db_name" {
  description = "PostgreSQL database name"
  type        = string
  default     = "student_db"
}

variable "app_image_name" {
  description = "Local Docker image tag built for the Student Management app"
  type        = string
  default     = "student-mgmt:v1"
}

variable "app_container_name" {
  description = "Container name for the Student Management web app"
  type        = string
  default     = "student-mgmt-tf-app"
}

variable "app_port" {
  description = "Host port mapped to the application container"
  type        = number
  default     = 5050
}

variable "app_version" {
  description = "Application version label passed via environment variable"
  type        = string
  default     = "1.0.0-terraform"
}
