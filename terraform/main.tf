terraform {
  required_version = ">= 1.5.0"

  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 3.0.2"
    }
  }
}

provider "docker" {}

# Resource 1: Dedicated Docker bridge network
resource "docker_network" "student_net" {
  name = var.network_name
}

# Resource 2: Persistent volume for PostgreSQL database
resource "docker_volume" "student_db_data" {
  name = var.volume_name
}

# Resource 3: Pull PostgreSQL Alpine image (lightweight)
resource "docker_image" "postgres_image" {
  name         = var.db_image
  keep_locally = true
}

# Resource 4: PostgreSQL database container
resource "docker_container" "db_container" {
  name  = var.db_container_name
  image = docker_image.postgres_image.image_id

  env = [
    "POSTGRES_USER=${var.db_user}",
    "POSTGRES_PASSWORD=${var.db_password}",
    "POSTGRES_DB=${var.db_name}"
  ]

  volumes {
    volume_name    = docker_volume.student_db_data.name
    container_path = "/var/lib/postgresql/data"
  }

  networks_advanced {
    name = docker_network.student_net.name
  }
}

# Resource 5: Student Management web application container
# (Uses the local image built in Task 4: docker build -t student-mgmt:v1 .)
resource "docker_container" "app_container" {
  name  = var.app_container_name
  image = var.app_image_name

  env = [
    "PORT=5000",
    "APP_VERSION=${var.app_version}",
    "DATABASE_URL=postgres://${var.db_user}:${var.db_password}@${var.db_container_name}:5432/${var.db_name}"
  ]

  ports {
    internal = 5000
    external = var.app_port
  }

  networks_advanced {
    name = docker_network.student_net.name
  }

  depends_on = [docker_container.db_container]
}
