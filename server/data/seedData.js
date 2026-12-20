function createSeedData() {
  return {
    elderProfile: [
      {
        _id: 'elder-1',
        name: '',
        age: null,
        bloodGroup: '',
        address: '',
        conditions: [],
        allergies: [],
        primaryDoctor: {
          name: '',
          specialty: '',
          phone: '',
          hospital: '',
        },
        insurance: {
          provider: '',
          policyNumber: '',
          groupId: '',
          validUntil: '',
          tpaHelpline: '',
          coverageAmount: '',
          cashlessHospitals: [],
        },
      },
    ],
    members: [],
    medications: [],
    duties: [],
    appointments: [],
    vitals: [],
    vaccinations: [],
    dietExercise: [],
    documents: [],
    emergencyContacts: [],
    emergencyAlerts: [],
    activityLogs: [],
    consentLogs: [],
  };
}

module.exports = { createSeedData };
