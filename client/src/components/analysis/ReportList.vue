<template>
    <div v-if="completedSteps.length > 0">
        <StepReport v-for="step in completedSteps" :key="step.id" :step="step" />
    </div>
</template>

<script setup lang="ts">
import type { WorkflowStep } from '@/types'
import StepReport from '@/components/analysis/StepReport.vue'

defineProps<{
    completedSteps: WorkflowStep[]
}>()
</script>
