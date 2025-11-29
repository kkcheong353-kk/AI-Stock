<template>
    <div v-if="completedSteps.length > 0">
        <StepReport v-for="(step, index) in completedSteps" :key="step.id" :step="step" :collapsed="index < completedSteps.length - 1" />
    </div>
</template>

<script setup lang="ts">
import type { WorkflowStep } from '@/types'
import StepReport from '@/components/analysis/StepReport.vue'

defineProps<{
    completedSteps: WorkflowStep[]
}>()
</script>
