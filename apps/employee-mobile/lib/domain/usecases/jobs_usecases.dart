import '../entities/employee_models.dart';
import '../repositories/jobs_repository.dart';

class GetAssignedJobs {
  const GetAssignedJobs(this.repository);

  final JobsRepository repository;

  Future<EmployeeJobsPayload> call() => repository.getAssignedJobs();
}

class GetJobDetail {
  const GetJobDetail(this.repository);

  final JobsRepository repository;

  Future<FieldJob> call(String jobId) => repository.getJobDetail(jobId);
}

class AcknowledgeJob {
  const AcknowledgeJob(this.repository);

  final JobsRepository repository;

  Future<JobStatusEvent> call(String jobId) => repository.acknowledgeJob(jobId);
}

class UpdateJobStatus {
  const UpdateJobStatus(this.repository);

  final JobsRepository repository;

  Future<JobStatusEvent> call({
    required String jobId,
    required JobStatus status,
  }) => repository.updateJobStatus(jobId: jobId, status: status);
}

class UploadJobEvidence {
  const UploadJobEvidence(this.repository);

  final JobsRepository repository;

  Future<Map<String, dynamic>> call({
    required String filePath,
    required String purpose,
  }) => repository.uploadEvidence(filePath: filePath, purpose: purpose);
}

class RegisterJobPhoto {
  const RegisterJobPhoto(this.repository);

  final JobsRepository repository;

  Future<Map<String, dynamic>> call({
    required String jobId,
    required Map<String, dynamic> body,
  }) => repository.registerJobPhoto(jobId: jobId, body: body);
}

class ProposeAdditionalWork {
  const ProposeAdditionalWork(this.repository);

  final JobsRepository repository;

  Future<Map<String, dynamic>> call({
    required String jobId,
    required Map<String, dynamic> body,
  }) => repository.proposeAdditionalWork(jobId: jobId, body: body);
}
