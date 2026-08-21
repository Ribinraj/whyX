import '../../domain/entities/employee_models.dart';
import '../../domain/repositories/jobs_repository.dart';
import '../auth/employee_auth_session.dart';

class SessionJobsRepository implements JobsRepository {
  const SessionJobsRepository(this.session);

  final EmployeeAuthSession session;

  @override
  Future<JobStatusEvent> acknowledgeJob(String jobId) async {
    final data = await session.post('/employees/me/jobs/$jobId/acknowledge');
    if (data is! Map<String, dynamic>) {
      throw const FormatException('Invalid acknowledgement response');
    }
    return _statusEventFromMutation(data);
  }

  @override
  Future<EmployeeJobsPayload> getAssignedJobs() async {
    final data = await session.get('/employees/me/jobs');
    return EmployeeJobsPayload.fromApiData(data);
  }

  @override
  Future<FieldJob> getJobDetail(String jobId) async {
    final data = await session.get('/bookings/$jobId');
    if (data is! Map<String, dynamic>) {
      throw const FormatException('Invalid work order detail');
    }
    return FieldJob.fromJson(data);
  }

  @override
  Future<Map<String, dynamic>> proposeAdditionalWork({
    required String jobId,
    required Map<String, dynamic> body,
  }) async {
    final data = await session.post(
      '/employees/me/jobs/$jobId/additional-work',
      body: body,
    );
    if (data is! Map<String, dynamic>) {
      throw const FormatException('Invalid additional-work response');
    }
    return data;
  }

  @override
  Future<Map<String, dynamic>> registerJobPhoto({
    required String jobId,
    required Map<String, dynamic> body,
  }) async {
    final data = await session.post(
      '/employees/me/jobs/$jobId/photos',
      body: body,
    );
    if (data is! Map<String, dynamic>) {
      throw const FormatException('Invalid photo registration response');
    }
    return data;
  }

  @override
  Future<JobStatusEvent> updateJobStatus({
    required String jobId,
    required JobStatus status,
  }) async {
    final data = await session.post(
      '/employees/me/jobs/$jobId/status/${status.apiValue}',
    );
    if (data is! Map<String, dynamic>) {
      throw const FormatException('Invalid status response');
    }
    return _statusEventFromMutation(data);
  }

  @override
  Future<Map<String, dynamic>> uploadEvidence({
    required String filePath,
    required String purpose,
  }) => session.uploadMedia(filePath: filePath, purpose: purpose);

  JobStatusEvent _statusEventFromMutation(Map<String, dynamic> data) {
    final status = JobStatusText.fromApi(data['status']?.toString() ?? '');
    final updatedAt = DateTime.tryParse(data['updatedAt']?.toString() ?? '');
    if (updatedAt == null) {
      throw const FormatException('Invalid status timestamp');
    }
    return JobStatusEvent(toStatus: status, createdAtUtc: updatedAt.toUtc());
  }
}
