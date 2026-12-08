output "network_name" {
  description = "Created Docker network name"
  value       = docker_network.student_net.name
}

output "volume_name" {
  description = "Created Docker volume name"
  value       = docker_volume.student_db_data.name
}

output "db_container_id" {
  description = "ID of the provisioned PostgreSQL container"
  value       = docker_container.db_container.id
}

output "app_container_id" {
  description = "ID of the provisioned Student Management app container"
  value       = docker_container.app_container.id
}

output "application_url" {
  description = "URL to access the Terraform-provisioned Student Management app"
  value       = "http://localhost:${var.app_port}"
}
