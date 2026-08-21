import '../entities/employee_models.dart';

abstract interface class JobsRepository {
  Future<EmployeeJobsPayload> getAssignedJobs();
  Future<FieldJob> getJobDetail(String jobId);
  Future<JobStatusEvent> acknowledgeJob(String jobId);
  Future<JobStatusEvent> updateJobStatus({
    required String jobId,
    required JobStatus status,
  });
  Future<Map<String, dynamic>> uploadEvidence({
    required String filePath,
    required String purpose,
  });
  Future<Map<String, dynamic>> registerJobPhoto({
    required String jobId,
    required Map<String, dynamic> body,
  });
  Future<Map<String, dynamic>> proposeAdditionalWork({
    required String jobId,
    required Map<String, dynamic> body,
  });
}
